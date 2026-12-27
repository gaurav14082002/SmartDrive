export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export function getDriverId(driver) {
  return driver?._id || driver?.id || "";
}

export function formatTransmissionLabel(vehicleTypes = []) {
  const joined = vehicleTypes.join(" ").toLowerCase();
  const hasManual = joined.includes("manual");
  const hasAuto = joined.includes("automatic");

  if (hasManual && hasAuto) return "Manual & automatic";
  if (hasAuto) return "Automatic";
  if (hasManual) return "Manual";
  return vehicleTypes[0] || "Car";
}

export function formatComfortLabel(comfortList = []) {
  const normalized = comfortList.map((c) => c.toLowerCase());
  const ladies = normalized.includes("ladies");
  const gents = normalized.includes("gents");

  if (ladies && gents) return "Ladies & gents";
  if (ladies) return "Ladies preferred";
  if (gents) return "Gents preferred";
  return "All learners";
}

export function getFeaturedReviewText(driver) { // OC — unused after description/review quote removed from cards; delete this function after review manually
  if (Array.isArray(driver?.reviews) && driver.reviews.length > 0) { // OC
    return `“${driver.reviews[0].comment}”`; // OC
  } // OC
  return "Verified local driving instructor."; // OC — removed description fallback
}
