export function paymentRecordHref(saleId: string, customer: string | { _id: string } | null | undefined): string | null {
  const customerId = typeof customer === 'string' ? customer : customer?._id;
  if (!/^[a-f\d]{24}$/i.test(saleId) || !customerId || !/^[a-f\d]{24}$/i.test(customerId)) return null;
  return '/payments/record?' + new URLSearchParams({ saleId, customerId }).toString();
}
