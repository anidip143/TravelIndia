const generatePDF = async (trip) => {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  let y = 20;
  function paragraph(text, size = 11, left = 20) {
    doc.setFontSize(size);
    const content = String(text).replace(/₹\s*/g, "INR ");
    const width = doc.internal.pageSize.getWidth() - left - 20;
    const leading = size * 0.48;
    for (const line of doc.splitTextToSize(content, width)) {
      if (y + leading > doc.internal.pageSize.getHeight() - 18) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, left, y);
      y += leading;
    }
  }
  paragraph("TravelIndia itinerary", 22);
  paragraph(trip.destination || "Travel plan", 16);
  if (trip.departure) paragraph("Departure: " + trip.departure);
  paragraph("Estimated cost: " + (trip.budget || "Flexible"));
  if (Number.isSafeInteger(trip.budgetPaise)) paragraph("Trip budget: INR " + (trip.budgetPaise / 100).toLocaleString("en-IN"));
  paragraph("Suggested stay: " + (trip.hotel?.name || "To be confirmed"));
  if (trip.hotel?.address) paragraph(trip.hotel.address);
  paragraph("Costs are estimates. Confirm prices and availability before travel.");
  y += 6;
  paragraph("Day-by-day itinerary", 18);
  (trip.days || []).forEach((day) => {
    paragraph(day.day, 14);
    (day.activities || []).forEach((activity) => {
      paragraph("- " + activity, 11, 27);
    });
    y += 5;
  });

  paragraph("Restaurants", 18);
  (trip.restaurants || []).forEach((item) => {
    const restaurant = typeof item === "string" ? item : `${item.name || "Restaurant"}${item.address ? ` - ${item.address}` : ""}`;
    paragraph("- " + restaurant, 11, 27);
  });

  y += 5;
  paragraph("Travel tips", 18);
  (trip.tips || []).forEach((tip) => {
    paragraph("- " + tip, 11, 27);
  });
  doc.save("TravelIndia-itinerary.pdf");
};

export default generatePDF;
