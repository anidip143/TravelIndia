/** Indicative INR price for the entire group; the API independently prices the confirmation. */
export function estimateBooking(
  price: number,
  guideDays: number,
  days: number,
  travelers: number,
  fixedPackage: boolean,
): number {
  const unit = fixedPackage ? price : Math.round((price / guideDays) * days);
  return unit * travelers;
}
