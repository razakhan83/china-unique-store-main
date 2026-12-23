import 'server-only';

import { revalidatePath, revalidateTag } from 'next/cache';
import mongoose from 'mongoose';
import { dashboardTags } from '@/features/dashboard/dashboard-cache';
import { orderTags } from '@/features/order/order-cache';
import { trackNocParcel, fetchNocPortalDashboard } from '@/features/order/order-courier';
import { saveOrderWithStock } from '@/features/order/order-inventory';
import { isBankPaymentPending, BANK_PENDING_MESSAGE } from '@/features/order/order-payment';
import { courierTransition, mapNocStatusToStoreLifecycle } from '@/features/order/order-status';
import mongooseConnect from '@/lib/mongooseConnect';
import { parseDateSafe } from '@/lib/timeAgo';
import Order from '@/models/Order';

// The route handlers calling these check the admin first. Each returns { body, status }.

function findLatestNocEvent(details) {
  if (!Array.isArray(details) || details.length === 0) return null;
  if (details.length === 1) return details[0];

  let latest = details[0];
  let maxTime = parseDateSafe(latest.DateTime || latest.dateTime || latest.Date_Time || latest.Date)?.getTime() || 0;

  for (let i = 1; i < details.length; i++) {
    const item = details[i];
    const parsed = parseDateSafe(item.DateTime || item.dateTime || item.Date_Time || item.Date);
    const itemTime = parsed ? parsed.getTime() : 0;
    if (itemTime > maxTime || (itemTime === maxTime && itemTime > 0)) {
      maxTime = itemTime;
      latest = item;
    } else if (maxTime === 0 && itemTime === 0) {
      latest = item;
    }
  }
  return latest;
}

export async function syncCourierStatus(orderIds) {
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return { status: 400, body: { success: false, error: 'Please provide at least one order ID to sync.' } };
  }

  await mongooseConnect();

  const validObjectIds = orderIds
    .filter((id) => mongoose.Types.ObjectId.isValid(id) && id.length === 24)
    .map((id) => new mongoose.Types.ObjectId(id));
  const orderIdStrings = orderIds.map(String);

  const orConditions = [{ orderId: { $in: orderIdStrings } }];
  if (validObjectIds.length > 0) {
    orConditions.push({ _id: { $in: validObjectIds } });
  }

  const orders = await Order.find({
    $or: orConditions,
    isDeleted: { $ne: true },
  });

  if (orders.length === 0) {
    return { status: 404, body: { success: false, error: 'No matching orders found.' } };
  }

  // Fetch live portal dashboard in parallel for all relevant portal keys
  const portalKeys = [...new Set(orders.map((o) => o.nocAccountId || 'portal_1'))];
  const portalRowsMap = new Map();

  await Promise.all(
    portalKeys.map(async (pKey) => {
      try {
        const rows = await fetchNocPortalDashboard(pKey);
        for (const r of rows) {
          if (r.parcelNo) {
            portalRowsMap.set(r.parcelNo, r);
          }
        }
      } catch (err) {
        console.warn(`[Sync Status] Portal dashboard fetch failed for ${pKey}:`, err?.message);
      }
    })
  );

  const now = new Date();

  // Process all orders concurrently in parallel
  const results = await Promise.all(
    orders.map(async (order) => {
      if (isBankPaymentPending(order)) {
        return { orderId: order.orderId, _id: String(order._id), success: false, error: BANK_PENDING_MESSAGE };
      }
      const wasDraft = order.isDraft === true;
      let trackingNumber = (order.nocParcelNo || order.trackingNumber || order.nocThirdPartyNo || '').trim();
      const portalKey = order.nocAccountId || 'portal_1';

      // Matched by tracking number only. Name or city matching can attach another customer's parcel.
      let portalInfo = trackingNumber
        ? (portalRowsMap.get(trackingNumber) || portalRowsMap.get(order.nocParcelNo) || portalRowsMap.get(order.trackingNumber))
        : null;

      if (portalInfo) {
        if (portalInfo.courier) order.courierName = portalInfo.courier;
        if (portalInfo.thirdPartyNo) order.nocThirdPartyNo = portalInfo.thirdPartyNo;
        if (portalInfo.parcelNo) {
          order.nocParcelNo = portalInfo.parcelNo;
          trackingNumber = portalInfo.parcelNo;
        }
        if (order.isDraft) order.isDraft = false;
        if (['Draft', 'Pending', 'Order Confirmed', 'Packed'].includes(order.status)) {
          order.status = 'Shipped';
        }
      }

      if (!trackingNumber) {
        return {
          orderId: order.orderId,
          _id: String(order._id),
          success: false,
          error: 'No tracking number found on NOC for this order.',
        };
      }

      try {
        let trackingData = await trackNocParcel(trackingNumber, portalKey);

        // If tracking via parcel number had no detail but 3rd party CN exists, try 3rd party CN
        if ((!trackingData?.detail || trackingData.detail.length === 0) && order.nocThirdPartyNo && order.nocThirdPartyNo !== trackingNumber) {
          const altData = await trackNocParcel(order.nocThirdPartyNo, portalKey);
          if (altData?.Response === 'success' && Array.isArray(altData?.detail) && altData.detail.length > 0) {
            trackingData = altData;
          }
        }

        if (trackingData?.Response === 'success' && Array.isArray(trackingData?.detail) && trackingData.detail.length > 0) {
          const latest = findLatestNocEvent(trackingData.detail) || trackingData.detail[0];
          let rawStatus = latest.PacelStatus || latest.ParcelStatus || latest.Status || 'Booked';
          let rawTime = latest.DateTime || latest.dateTime || latest.Date_Time || latest.Date || '';
          const remarks = latest.Remarks || '';

          // If portal dashboard has live advanced status (e.g. INTRANSIT, DELIVERED) while GetParcelTracking only returned initial pickup:
          if (portalInfo?.status && !portalInfo.status.match(/\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/)) {
            const portal = mapNocStatusToStoreLifecycle(portalInfo.status);
            const latestStatus = mapNocStatusToStoreLifecycle(rawStatus)?.status;
            const early = latestStatus === 'Shipped' || latestStatus === 'Out For Delivery';
            if (early && portal && (portal.status === 'Delivered' || portal.status === 'Returned' ||
                (latestStatus === 'Shipped' && portal.status === 'Out For Delivery'))) {
              rawStatus = portalInfo.status;
              if (portalInfo.statusDate) {
                rawTime = portalInfo.statusDate;
              }
            }
          }

          // Ensure rawStatus is never a date/time string
          if (rawStatus && rawStatus.match(/\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/)) {
            if (!rawTime) rawTime = rawStatus;
            rawStatus = portalInfo?.status && !portalInfo.status.match(/\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/) 
              ? portalInfo.status 
              : (order.nocStatus && !order.nocStatus.match(/\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/) ? order.nocStatus : 'Booked');
          }

          const rawCourierCandidate = 
            latest.CourierName || 
            latest.Courier || 
            latest.ThirdPartyCourier || 
            latest.Courier_Name || 
            latest['3rdPartyCourier'] ||
            portalInfo?.courier ||
            trackingData.CourierName || 
            trackingData.Courier || 
            order.courierName || 
            'NOC';

          const rawCourier = String(rawCourierCandidate || 'NOC').trim();

          const raw3rdParty = 
            latest.ThirdPartyNo || 
            latest.ThirdPartyNumber || 
            latest.ThirdPartyCN || 
            latest.TPNo || 
            latest.ThirdPartyTracking || 
            latest['3rdPartyNo'] || 
            latest.ReferenceNo || 
            portalInfo?.thirdPartyNo ||
            trackingData.ThirdPartyNo || 
            '';

          const rawParcelNo = latest.ParcelNo || portalInfo?.parcelNo || trackingData.ParcelNo || order.nocParcelNo || trackingNumber;
          
          const is3rdPartyValid = 
            raw3rdParty && 
            String(raw3rdParty).trim() !== '' && 
            String(raw3rdParty).trim().toUpperCase() !== 'N/A' && 
            String(raw3rdParty).trim().toUpperCase() !== 'NA' && 
            String(raw3rdParty).trim().toLowerCase() !== 'null' && 
            String(raw3rdParty).trim().toLowerCase() !== 'undefined';

          const finalThirdPartyNo = is3rdPartyValid ? String(raw3rdParty).trim() : (order.nocThirdPartyNo || '');
          const finalParcelNo = String(rawParcelNo || trackingNumber).trim();
          const effectiveTrackingNumber = is3rdPartyValid ? finalThirdPartyNo : finalParcelNo;

          // Automatically resolve store lifecycle & payment status from live NOC tracking
          const lifecycleUpdate = courierTransition(order, rawStatus);

          let newStoreStatus = order.status;
          let newPaymentStatus = order.paymentStatus;

          if (lifecycleUpdate) {
            if (lifecycleUpdate.status && order.status !== 'Completed') {
              newStoreStatus = lifecycleUpdate.status;
            }
            if (lifecycleUpdate.paymentStatus) {
              newPaymentStatus = lifecycleUpdate.paymentStatus;
            }
          }

          const hasChanged =
            order.nocStatus !== rawStatus ||
            order.nocStatusTime !== rawTime ||
            order.courierName !== rawCourier ||
            order.nocParcelNo !== finalParcelNo ||
            order.nocThirdPartyNo !== finalThirdPartyNo ||
            order.status !== newStoreStatus ||
            order.paymentStatus !== newPaymentStatus;

          if (order.status !== newStoreStatus) {
            if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
            order.statusHistory.push({ status: newStoreStatus, timestamp: now });
          }

          // Record tracking events from NOC detail
          if (Array.isArray(trackingData?.detail) && trackingData.detail.length > 0) {
            const mappedEvents = trackingData.detail.map((d) => {
              const dTime = d.DateTime || d.dateTime || d.Date_Time || d.Date || '';
              return {
                status: d.PacelStatus || d.ParcelStatus || d.Status || 'Status Update',
                remarks: d.Remarks || '',
                dateTime: dTime,
                timestamp: parseDateSafe(dTime)?.getTime() || 0,
              };
            });
            order.nocTrackingEvents = mappedEvents;
          } else if (rawStatus) {
            if (!Array.isArray(order.nocTrackingEvents)) order.nocTrackingEvents = [];
            const eventTimestamp = parseDateSafe(rawTime)?.getTime() || Date.now();
            const exists = order.nocTrackingEvents.some((e) => e.status.toUpperCase() === rawStatus.toUpperCase());
            if (!exists) {
              order.nocTrackingEvents.push({
                status: rawStatus,
                remarks: remarks || '',
                dateTime: rawTime,
                timestamp: eventTimestamp,
              });
            }
          }

          // Determine genuine status time: Never overwrite an existing status milestone with a newer dashboard time
          let effectiveStatusTime = rawTime;
          const matchingExistingEvent = Array.isArray(order.nocTrackingEvents)
            ? order.nocTrackingEvents.find((e) => (e.status || '').trim().toUpperCase() === (rawStatus || '').trim().toUpperCase())
            : null;

          if (matchingExistingEvent?.dateTime) {
            effectiveStatusTime = matchingExistingEvent.dateTime;
          } else if (order.nocStatus && order.nocStatus.toUpperCase() === (rawStatus || '').toUpperCase() && order.nocStatusTime) {
            effectiveStatusTime = order.nocStatusTime;
          }

          order.nocStatus = rawStatus;
          order.nocStatusTime = effectiveStatusTime;
          order.courierName = rawCourier;
          order.nocParcelNo = finalParcelNo;
          order.nocThirdPartyNo = finalThirdPartyNo;
          order.nocRemarks = remarks;
          order.nocLastTrackedAt = now;
          order.status = newStoreStatus;
          order.paymentStatus = newPaymentStatus;

          await saveOrderWithStock(order, { publishing: wasDraft });

          return {
            orderId: order.orderId,
            _id: String(order._id),
            success: true,
            changed: hasChanged,
            nocStatus: rawStatus,
            nocStatusTime: effectiveStatusTime,
            courierName: rawCourier,
            nocParcelNo: finalParcelNo,
            nocThirdPartyNo: finalThirdPartyNo,
            effectiveTrackingNumber,
            nocRemarks: remarks,
            nocLastTrackedAt: now,
            nocTrackingEvents: order.nocTrackingEvents || [],
            status: order.status,
            paymentStatus: order.paymentStatus,
          };
        } else if (portalInfo?.status && !portalInfo.status.match(/\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/)) {
          // Dashboard row fallback when GetParcelTracking returned no detail array
          const rawStatus = portalInfo.status;
          let rawTime = portalInfo.statusDate || order.nocStatusTime || '';
          const rawCourier = portalInfo.courier || order.courierName || 'NOC';
          const finalThirdPartyNo = portalInfo.thirdPartyNo || order.nocThirdPartyNo || '';
          const finalParcelNo = portalInfo.parcelNo || order.nocParcelNo || trackingNumber;
          const effectiveTrackingNumber = finalThirdPartyNo || finalParcelNo;

          const lifecycleUpdate = courierTransition(order, rawStatus);
          let newStoreStatus = order.status;
          let newPaymentStatus = order.paymentStatus;

          if (lifecycleUpdate) {
            if (lifecycleUpdate.status && order.status !== 'Completed') {
              newStoreStatus = lifecycleUpdate.status;
            }
            if (lifecycleUpdate.paymentStatus) {
              newPaymentStatus = lifecycleUpdate.paymentStatus;
            }
          }

          // Determine genuine status time: Never overwrite an existing status milestone with a newer dashboard time
          let effectiveStatusTime = rawTime;
          const matchingExistingEvent = Array.isArray(order.nocTrackingEvents)
            ? order.nocTrackingEvents.find((e) => (e.status || '').trim().toUpperCase() === (rawStatus || '').trim().toUpperCase())
            : null;

          if (matchingExistingEvent?.dateTime) {
            effectiveStatusTime = matchingExistingEvent.dateTime;
          } else if (order.nocStatus && order.nocStatus.toUpperCase() === (rawStatus || '').toUpperCase() && order.nocStatusTime) {
            effectiveStatusTime = order.nocStatusTime;
          }

          if (!Array.isArray(order.nocTrackingEvents)) order.nocTrackingEvents = [];
          const exists = order.nocTrackingEvents.some((e) => (e.status || '').toUpperCase() === rawStatus.toUpperCase());
          if (!exists) {
            order.nocTrackingEvents.push({
              status: rawStatus,
              remarks: 'Status updated from NOC Courier Portal',
              dateTime: effectiveStatusTime || rawTime,
              timestamp: parseDateSafe(effectiveStatusTime || rawTime)?.getTime() || Date.now(),
            });
          }

          const hasChanged =
            order.nocStatus !== rawStatus ||
            order.nocStatusTime !== effectiveStatusTime ||
            order.courierName !== rawCourier ||
            order.nocParcelNo !== finalParcelNo ||
            order.nocThirdPartyNo !== finalThirdPartyNo ||
            order.status !== newStoreStatus ||
            order.paymentStatus !== newPaymentStatus;

          if (order.status !== newStoreStatus) {
            if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
            order.statusHistory.push({ status: newStoreStatus, timestamp: now });
          }

          order.nocStatus = rawStatus;
          order.nocStatusTime = effectiveStatusTime;
          order.courierName = rawCourier;
          order.nocParcelNo = finalParcelNo;
          order.nocThirdPartyNo = finalThirdPartyNo;
          order.nocLastTrackedAt = now;
          order.status = newStoreStatus;
          order.paymentStatus = newPaymentStatus;

          await saveOrderWithStock(order, { publishing: wasDraft });

          return {
            orderId: order.orderId,
            _id: String(order._id),
            success: true,
            changed: hasChanged,
            nocStatus: rawStatus,
            nocStatusTime: effectiveStatusTime,
            courierName: rawCourier,
            nocParcelNo: finalParcelNo,
            nocThirdPartyNo: finalThirdPartyNo,
            effectiveTrackingNumber,
            nocLastTrackedAt: now,
            nocTrackingEvents: order.nocTrackingEvents || [],
            status: order.status,
            paymentStatus: order.paymentStatus,
          };
        }

        // Fallback if no timeline details yet
        await saveOrderWithStock(order, { publishing: wasDraft });
        return {
          orderId: order.orderId,
          _id: String(order._id),
          success: true,
          changed: false,
          nocStatus: order.nocStatus || 'Booked',
          courierName: order.courierName || 'NOC',
          nocParcelNo: order.nocParcelNo || trackingNumber,
          nocThirdPartyNo: order.nocThirdPartyNo || '',
          nocLastTrackedAt: now,
          status: order.status,
          paymentStatus: order.paymentStatus,
        };
      } catch (itemErr) {
        console.error(`[Sync Status] Tracking failed for ${order.orderId}:`, itemErr);
        return {
          orderId: order.orderId,
          _id: String(order._id),
          success: false,
          changed: false,
          error: itemErr.message || 'Failed to track parcel',
        };
      }
    })
  );

  const successfulCount = results.filter((r) => r.success).length;
  const changedCount = results.filter((r) => r.changed).length;

  if (changedCount > 0) {
    try {
      revalidateTag(orderTags.all, { expire: 0 });
      revalidateTag(dashboardTags.all, { expire: 0 });
      revalidatePath('/admin/orders');
    } catch (revErr) {
      console.error('Error revalidating orders cache after NOC sync:', revErr);
    }
  }

  return { body: {
    success: true,
    message: `Synced ${successfulCount} of ${orders.length} order(s) with NOC Courier.`,
    successfulCount,
    changedCount,
    results,
  } };
}

/** The parcel rows of an uploaded NOC sheet, or null when the workbook has no sheet. */
export async function parseNocSheet(file) {
  const parsedRows = [];
  const buffer = Buffer.from(await file.arrayBuffer());
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    return null;
  }

  // Detect header columns dynamically
  let courierCol = -1;
  let parcelCol = -1;
  let thirdPartyCol = -1;
  let phoneCol = -1;
  let orderIdCol = -1;
  let nameCol = -1;

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1 || (courierCol === -1 && parcelCol === -1)) {
      row.eachCell((cell, colNumber) => {
        const val = String(cell.value || '').trim().toLowerCase();
        if (val.includes('courier')) courierCol = colNumber;
        if (val.includes('parcel') || val.includes('tracking') || val.includes('cn')) parcelCol = colNumber;
        if (val.includes('3rd') || val.includes('third') || val.includes('party')) thirdPartyCol = colNumber;
        if (val.includes('phone') || val.includes('cell') || val.includes('mobile') || val.includes('contact')) phoneCol = colNumber;
        if (val.includes('order') || val.includes('ref') || val.includes('instruction') || val.includes('note')) orderIdCol = colNumber;
        if (val.includes('consignee') || val.includes('customer') || val.includes('name')) nameCol = colNumber;
      });
      return;
    }

    const rawCourier = courierCol !== -1 ? String(row.getCell(courierCol).value || '').trim() : '';
    const rawParcelNo = parcelCol !== -1 ? String(row.getCell(parcelCol).value || '').trim() : '';
    const raw3rdParty = thirdPartyCol !== -1 ? String(row.getCell(thirdPartyCol).value || '').trim() : '';
    const rawPhone = phoneCol !== -1 ? String(row.getCell(phoneCol).value || '').trim() : '';
    const rawOrderId = orderIdCol !== -1 ? String(row.getCell(orderIdCol).value || '').trim() : '';
    const rawName = nameCol !== -1 ? String(row.getCell(nameCol).value || '').trim() : '';

    if (rawParcelNo || raw3rdParty) {
      parsedRows.push({
        courier: rawCourier,
        parcelNo: rawParcelNo,
        thirdPartyNo: raw3rdParty,
        phone: rawPhone,
        orderId: rawOrderId,
        name: rawName,
      });
    }
  });

  return parsedRows;
}

export async function syncNocSheetRows(parsedRows) {
  if (parsedRows.length === 0) {
    return { status: 400, body: { success: false, error: 'No valid parcel rows found to sync.' } };
  }

  await mongooseConnect();

  let updatedCount = 0;
  const updateResults = [];

  for (const row of parsedRows) {
    const pNo = String(row.parcelNo || row.ParcelNo || '').trim();
    const tpNo = String(row.thirdPartyNo || row['3RD Party NO'] || row['3rdPartyNo'] || '').trim();
    const courier = String(row.courier || row.Courier || '').trim();
    const rawOrderRef = String(row.orderId || row.OrderId || row.Reference || '').trim();

    if (!pNo && !tpNo) continue;

    const isTpValid =
      tpNo !== '' &&
      tpNo.toUpperCase() !== 'N/A' &&
      tpNo.toUpperCase() !== 'NA' &&
      tpNo.toLowerCase() !== 'null' &&
      tpNo.toLowerCase() !== 'undefined';

    const finalTp = isTpValid ? tpNo : '';
    const finalCourier = courier || 'NOC';

    // Find matching order in DB
    const orQuery = [];
    if (pNo) {
      orQuery.push({ trackingNumber: pNo }, { nocParcelNo: pNo });
    }
    if (finalTp) {
      orQuery.push({ nocThirdPartyNo: finalTp });
    }

    // If extracted phone or order reference exists in sheet row, match by that as well!
    if (rawOrderRef) {
      const cleanRefMatch = rawOrderRef.match(/ORD-[A-Z0-9]+/i);
      if (cleanRefMatch) {
        orQuery.push({ orderId: cleanRefMatch[0].toUpperCase() });
      }
    }
    if (orQuery.length === 0) continue;

    const order = await Order.findOne({ $or: orQuery, isDeleted: { $ne: true } });

    if (order && !isBankPaymentPending(order)) {
      let changed = false;
      if (finalCourier && order.courierName !== finalCourier) {
        order.courierName = finalCourier;
        changed = true;
      }
      if (pNo && order.nocParcelNo !== pNo) {
        order.nocParcelNo = pNo;
        changed = true;
      }
      if (order.nocThirdPartyNo !== finalTp) {
        order.nocThirdPartyNo = finalTp;
        changed = true;
      }
      const wasDraft = order.isDraft === true;
      if (order.isDraft) {
        order.isDraft = false;
        changed = true;
      }
      if (['Draft', 'Pending', 'Order Confirmed', 'In Process', 'Packed'].includes(order.status)) {
        order.status = 'Shipped';
        changed = true;
      }

      if (changed) {
        await saveOrderWithStock(order, { publishing: wasDraft });
        updatedCount++;
        updateResults.push({
          orderId: order.orderId,
          courier: order.courierName,
          parcelNo: order.nocParcelNo,
          thirdPartyNo: order.nocThirdPartyNo,
        });
      }
    }
  }

  if (updatedCount > 0) {
    revalidateTag(orderTags.all, { expire: 0 });
    revalidateTag(dashboardTags.all, { expire: 0 });
    revalidatePath('/admin/orders');
  }

  return { body: {
    success: true,
    message: `Successfully synchronized ${updatedCount} order(s) from NOC sheet.`,
    updatedCount,
    totalRowsProcessed: parsedRows.length,
    updateResults,
  } };
}
