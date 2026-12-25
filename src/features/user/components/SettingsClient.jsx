'use client';

import { runTask } from '@/lib/runTask';
import { updateUserSettingsAction } from '@/features/user/user-actions';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useOnChange } from '@/hooks/useClientState';
import { Check, ChevronLeft, ChevronsUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { InlineCombobox, InlineComboboxItem } from '@/components/ui/inline-combobox';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { PAKISTAN_CITIES } from '@/lib/cities';
import { cn } from '@/lib/utils';

export default function SettingsClient({ profile }) {
  const { status } = useSession();
  const router = useRouter();
  
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(profile);
  useOnChange(profile, setFormData);
  const [cityOpen, setCityOpen] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, router]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    await runTask(async () => {
      const result = await updateUserSettingsAction({
        name: formData.name,
        phone: formData.phone,
        city: formData.city,
        address: formData.address,
        landmark: formData.landmark,
      });

      if (!result.success) throw new Error('Failed to update settings');
      
      toast.success('Settings saved');
    }, (error) => {
      console.error(error);
      toast.error('Unable to save. Check your connection and try again.');
    }, () => {
      setSaving(false);
    });
  };

  const setField = (name) => (event) => setFormData({ ...formData, [name]: event.target.value });

  return (
    <div className="store-container py-6 md:py-10">
      <div className="mx-auto max-w-2xl">
        <Button variant="ghost" className="mb-4 -ml-3 text-muted-foreground" onClick={() => router.back()}>
          <ChevronLeft data-icon="inline-start" />
          Back
        </Button>

        <h1 className="type-page">Account settings</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Your contact and delivery details for checkout.
        </p>

        <form onSubmit={handleSave} className="mt-6 flex flex-col gap-6">
          <Card className="py-5">
            <CardHeader>
              <CardTitle className="type-title font-semibold">Profile</CardTitle>
              <CardDescription>
                Basic account details synced from your login.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-5 sm:grid-cols-2 sm:gap-4">
                <Field>
                  <FieldLabel htmlFor="name">Full name</FieldLabel>
                  <Input
                    id="name"
                    name="name"
                    autoComplete="name"
                    value={formData.name}
                    onChange={setField('name')}
                    placeholder="e.g. Ayesha Khan"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="email">Email address</FieldLabel>
                  <Input id="email" value={formData.email} disabled />
                  <FieldDescription>
                    Email is locked to your signed-in Google account for security.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card className="pt-5">
            <CardHeader>
              <CardTitle className="type-title font-semibold">Delivery details</CardTitle>
              <CardDescription>
                These details will be pre-filled during checkout.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="phone">Phone number</FieldLabel>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="e.g. 0300 1234567"
                    value={formData.phone}
                    onChange={setField('phone')}
                  />
                </Field>
                <div className="grid gap-5 md:grid-cols-2 md:gap-4">
                  <Field>
                    <FieldLabel htmlFor="city">City</FieldLabel>
                    <Popover open={cityOpen} onOpenChange={setCityOpen}>
                      <PopoverTrigger
                        render={
                          <Button
                            id="city"
                            variant="outline"
                            role="combobox"
                            aria-expanded={cityOpen}
                            className={cn('w-full justify-between border-field bg-card px-3.5 text-base font-normal hover:border-field-strong hover:bg-card md:text-sm', !formData.city && 'text-muted-foreground')}
                          />
                        }
                      >
                        {formData.city || 'Select your city'}
                        <ChevronsUpDown className="text-muted-foreground" />
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--anchor-width)] p-0" align="start">
                        <InlineCombobox
                          items={PAKISTAN_CITIES}
                          placeholder="Search city"
                          empty="No city found."
                          onChoose={city => {
                            setFormData({ ...formData, city: city === formData.city ? "" : city });
                            setCityOpen(false);
                          }}
                        >
                          {city => (
                            <InlineComboboxItem key={city} value={city}>
                              <Check
                                className={cn(
                                  "mr-2 size-4",
                                  formData.city === city ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {city}
                            </InlineComboboxItem>
                          )}
                        </InlineCombobox>
                      </PopoverContent>
                    </Popover>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="landmark">Nearest landmark</FieldLabel>
                    <Input
                      id="landmark"
                      placeholder="e.g. Near ABC Hospital"
                      value={formData.landmark}
                      onChange={setField('landmark')}
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="address">Complete address</FieldLabel>
                  <Textarea
                    id="address"
                    name="address"
                    autoComplete="street-address"
                    placeholder="House or office number, street, area"
                    value={formData.address}
                    onChange={setField('address')}
                  />
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter className="mt-1">
              <Button type="submit" className="ml-auto min-w-36 max-sm:w-full" disabled={saving}>
                {saving ? <Spinner data-icon="inline-start" /> : null}
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>
    </div>
  );
}
