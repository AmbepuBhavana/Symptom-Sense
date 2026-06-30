const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const db = require('../db');

// GET /api/report/pdf/:reportId
router.get('/pdf/:reportId', async (req, res) => {
  const { reportId } = req.params;
  const userId = req.user.id;

  try {
    const reports = await db.findDocuments('reports', { _id: reportId });
    if (!reports || reports.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = reports[0];

    // Ownership check
    if (String(report.userId) !== String(userId)) {
      return res.status(403).json({ error: 'Unauthorized', details: 'You do not own this report' });
    }

    const aiResult = report.aiResult || {};

    // Initialize PDFKit Doc
    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      bufferPages: true
    });

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=SymptomSense_Report_${reportId}.pdf`);

    doc.pipe(res);

    // 1. Header / Branding
    doc.rect(50, 45, 500, 5).fill('#6366f1'); // Indigo accent bar
    doc.moveDown(1.5);
    
    doc.fillColor('#1e1b4b').fontSize(24).font('Helvetica-Bold').text('SymptomSense Health Report', { align: 'left' });
    doc.fillColor('#64748b').fontSize(10).font('Helvetica').text('Preliminary health insight powered by AI analysis', { align: 'left' });
    
    doc.moveDown(1.5);

    // 2. Patient Details Card
    doc.rect(50, 115, 500, 75).fill('#f8fafc');
    doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Patient Information', 65, 125);
    
    // Grid alignment
    doc.font('Helvetica').fontSize(10).fillColor('#475569');
    doc.text(`Age: ${report.patientContext?.age || 'N/A'}`, 65, 145);
    doc.text(`Gender: ${report.patientContext?.gender || 'N/A'}`, 180, 145);
    doc.text(`Language: ${report.language || 'English'}`, 320, 145);
    
    const formattedDate = new Date(report.createdAt).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    doc.text(`Report Date: ${formattedDate}`, 65, 165);

    doc.moveDown(4.5);

    // 3. Symptoms Entered
    doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Reported Symptoms', 50);
    doc.moveDown(0.5);
    doc.fillColor('#334155').fontSize(11).font('Helvetica-Oblique').text(`"${report.symptoms}"`, { width: 500, align: 'justify' });
    
    doc.moveDown(1.5);

    // 4. Severity Assessment
    doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Severity Assessment', 50);
    doc.moveDown(0.5);

    const severity = (aiResult.severity || 'low').toLowerCase();
    let severityColor = '#22c55e'; // default low (green)
    let severityLabel = 'LOW (Manageable at home)';
    
    if (severity === 'medium') {
      severityColor = '#f59e0b'; // orange/yellow
      severityLabel = 'MEDIUM (See a doctor soon)';
    } else if (severity === 'high') {
      severityColor = '#ef4444'; // red
      severityLabel = 'HIGH (See a doctor today)';
    } else if (severity === 'emergency') {
      severityColor = '#b91c1c'; // dark red
      severityLabel = 'EMERGENCY (Go to ER immediately)';
    }

    doc.rect(50, doc.y, 500, 28).fill('#f8fafc');
    doc.fillColor(severityColor).font('Helvetica-Bold').fontSize(11).text(severityLabel.toUpperCase(), 65, doc.y - 20);

    doc.moveDown(2);

    // 5. Possible Conditions Table/List
    doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Possible Health Conditions', 50);
    doc.moveDown(0.5);

    const conditions = aiResult.possibleConditions || [];
    if (conditions.length === 0) {
      doc.font('Helvetica').fontSize(10).fillColor('#64748b').text('No specific conditions identified.');
    } else {
      conditions.forEach((cond, idx) => {
        // Condition Name & Likelihood
        doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(11).text(`${idx + 1}. ${cond.name || 'Unknown Condition'}`);
        
        // Likelihood chip coloring
        const lhood = (cond.likelihood || 'low').toLowerCase();
        let chipColor = '#64748b';
        if (lhood === 'high') chipColor = '#ef4444';
        else if (lhood === 'medium') chipColor = '#f59e0b';
        else if (lhood === 'low') chipColor = '#22c55e';
        
        doc.fillColor(chipColor).font('Helvetica-Bold').fontSize(9).text(`Likelihood: ${cond.likelihood?.toUpperCase() || 'LOW'}`, { indent: 15 });
        doc.fillColor('#475569').font('Helvetica').fontSize(10).text(cond.description || '', { width: 480, indent: 15 });
        doc.moveDown(0.8);
      });
    }

    doc.moveDown(1);

    // Helper function to write bulleted lists
    const writeBulletList = (title, items, color) => {
      if (!items || items.length === 0) return;
      doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(14).text(title);
      doc.moveDown(0.5);
      doc.font('Helvetica').fontSize(10).fillColor('#334155');
      items.forEach(item => {
        doc.text(`*  ${item}`, { width: 480, indent: 15 });
        doc.moveDown(0.3);
      });
      doc.moveDown(1);
    };

    // 6. Home Remedies
    writeBulletList('Recommended Home Remedies', aiResult.homeRemedies, '#334155');

    // 7. Precautions
    writeBulletList('Precautionary Guidance', aiResult.precautions, '#334155');

    // 8. Seek Doctor If
    writeBulletList('Seek Professional Care If', aiResult.seekDoctorIf, '#334155');

    // 9. Disclaimer
    doc.moveDown(1);
    doc.rect(50, doc.y, 500, 45).fill('#fffbeb');
    doc.fillColor('#b45309').font('Helvetica-BoldOblique').fontSize(8.5).text('MEDICAL DISCLAIMER:', 60, doc.y - 38);
    doc.fillColor('#78350f').font('Helvetica-Oblique').fontSize(8).text(aiResult.disclaimer || 'SymptomSense is an AI-powered educational checker. It does not replace professional clinical evaluation or treatments.', 60, doc.y - 26, { width: 480 });

    // 10. Generate footers on all pages
    const pages = doc.bufferedPageRange();
    const genTimestamp = new Date().toLocaleString();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      
      // Footer line
      doc.strokeColor('#e2e8f0').lineWidth(0.5).moveTo(50, 740).lineTo(550, 740).stroke();
      
      // Footer text
      doc.fontSize(8).fillColor('#94a3b8').font('Helvetica');
      doc.text(`Report ID: ${reportId}   |   Generated: ${genTimestamp}`, 50, 748, { align: 'left', width: 350 });
      doc.text(`Page ${i + 1} of ${pages.count}`, 450, 748, { align: 'right', width: 100 });
    }

    doc.end();
  } catch (error) {
    console.error('Error generating PDF report:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to generate PDF document', details: error.message });
    }
  }
});

module.exports = router;
