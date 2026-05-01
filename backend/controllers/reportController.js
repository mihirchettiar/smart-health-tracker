// ============================================================
// Report Controller - Generate PDF health report
// ============================================================
const PDFDocument = require('pdfkit');
const HealthRecord = require('../models/HealthRecord');
const User = require('../models/User');

const generateReport = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const records = await HealthRecord.find({ user: req.user._id })
      .sort({ recordedAt: -1 })
      .limit(30);

    // Create PDF document
    const doc = new PDFDocument({ margin: 50 });

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=health-report-${Date.now()}.pdf`);

    doc.pipe(res);

    // ── Header ─────────────────────────────────────────────
    doc.fontSize(24).font('Helvetica-Bold')
      .text('Smart Health Tracker', { align: 'center' });
    doc.fontSize(14).font('Helvetica')
      .text('Personal Health Report', { align: 'center' });
    doc.moveDown();
    doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, { align: 'center' });
    doc.moveDown(2);

    // ── User Info ───────────────────────────────────────────
    doc.fontSize(16).font('Helvetica-Bold').text('Patient Information');
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(0.5);
    doc.fontSize(12).font('Helvetica');
    doc.text(`Name: ${user.name}`);
    doc.text(`Age: ${user.age || 'N/A'} years`);
    doc.text(`Gender: ${user.gender || 'N/A'}`);
    doc.text(`Height: ${user.height || 'N/A'} cm`);
    doc.text(`Weight: ${user.weight || 'N/A'} kg`);
    doc.text(`Activity Level: ${user.activityLevel || 'N/A'}`);
    doc.text(`Health Goal: ${user.goal || 'N/A'}`);
    doc.moveDown(2);

    // ── Current BMI ─────────────────────────────────────────
    if (user.height && user.weight) {
      const heightM = user.height / 100;
      const bmi = (user.weight / (heightM * heightM)).toFixed(2);
      const category = getBMICategory(parseFloat(bmi));

      doc.fontSize(16).font('Helvetica-Bold').text('Current BMI Status');
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);
      doc.fontSize(20).font('Helvetica-Bold').text(`BMI: ${bmi} — ${category}`, { align: 'center' });
      doc.moveDown(2);
    }

    // ── Recent Records ───────────────────────────────────────
    if (records.length > 0) {
      doc.fontSize(16).font('Helvetica-Bold').text('Recent Health Records');
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);

      // Table headers
      doc.fontSize(11).font('Helvetica-Bold');
      doc.text('Date', 50, doc.y, { continued: true, width: 120 });
      doc.text('Weight (kg)', 170, doc.y - doc.currentLineHeight(), { continued: true, width: 100 });
      doc.text('BMI', 270, doc.y - doc.currentLineHeight(), { continued: true, width: 80 });
      doc.text('Category', 350, doc.y - doc.currentLineHeight(), { width: 150 });
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.5);

      // Table rows
      doc.font('Helvetica').fontSize(10);
      records.slice(0, 20).forEach(record => {
        const date = new Date(record.recordedAt).toLocaleDateString('en-IN');
        doc.text(date, 50, doc.y, { continued: true, width: 120 });
        doc.text(String(record.weight), 170, doc.y - doc.currentLineHeight(), { continued: true, width: 100 });
        doc.text(String(record.bmi), 270, doc.y - doc.currentLineHeight(), { continued: true, width: 80 });
        doc.text(record.bmiCategory, 350, doc.y - doc.currentLineHeight(), { width: 150 });
        doc.moveDown(0.3);
      });
    }

    doc.moveDown(2);

    // ── Disclaimer ───────────────────────────────────────────
    doc.fontSize(9).font('Helvetica-Oblique')
      .fillColor('gray')
      .text('Disclaimer: This report is for informational purposes only. Please consult a healthcare professional for medical advice.', { align: 'center' });

    doc.end();
  } catch (err) {
    next(err);
  }
};

const getBMICategory = (bmi) => {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

module.exports = { generateReport };
