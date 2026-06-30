const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/history
router.get('/', async (req, res) => {
  const userId = req.user.id;
  const { severity, limit, skip, sort } = req.query;

  try {
    let reports = await db.findDocuments('reports', { userId });

    // Auto-seed demo logs if the user's history is empty
    if (reports.length === 0) {
      console.log(`History is empty for user ${userId}. Seeding mock demo reports...`);
      
      const demoReports = [
        {
          userId: userId,
          symptoms: "I have a mild sore throat, sneezing, and runny nose since yesterday morning.",
          language: "English",
          patientContext: { age: 28, gender: "male" },
          aiResult: {
            possibleConditions: [
              { name: "Common Cold", likelihood: "high", description: "A mild viral infection of the nose and throat." },
              { name: "Allergic Rhinitis", likelihood: "medium", description: "Inflammation in the nose caused by allergens like pollen or dust." }
            ],
            severity: "low",
            precautions: [
              "Stay warm and avoid sudden changes in temperature.",
              "Drink plenty of water, broth, or decaffeinated tea.",
              "Wash your hands frequently to prevent the spread of germs."
            ],
            seekDoctorIf: [
              "Difficulty breathing or swallowing develops.",
              "Fever exceeds 102°F or lasts more than 3 days.",
              "Symptoms last more than 10 days without improvement."
            ],
            homeRemedies: [
              "Gargle with warm salt water to relieve throat discomfort.",
              "Use saline nasal drops or rinses to clear congestion.",
              "Take a spoonful of honey to soothe coughing."
            ],
            disclaimer: "This is a seeded sample report from SymptomSense and is not a professional medical diagnosis."
          },
          usedFallback: true,
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
        },
        {
          userId: userId,
          symptoms: "I feel sudden chest tightness and mild shortness of breath when walking up a small hill.",
          language: "English",
          patientContext: { age: 28, gender: "male" },
          aiResult: {
            possibleConditions: [
              { name: "Angina pectoris", likelihood: "high", description: "Chest pain or discomfort that occurs if an area of your heart muscle doesn't get enough oxygen-rich blood." },
              { name: "Panic Attack", likelihood: "medium", description: "A sudden episode of intense fear or anxiety that triggers severe physical reactions." }
            ],
            severity: "emergency",
            precautions: [
              "Stop all physical activity and sit down immediately.",
              "Loosen any tight clothing around your neck or chest.",
              "Stay calm and try to take slow, steady breaths."
            ],
            seekDoctorIf: [
              "Chest pain radiates to your left arm, shoulder, neck, or jaw.",
              "Accompanied by sweating, nausea, shortness of breath, or dizziness.",
              "Pain lasts longer than 5 minutes or worsens after resting."
            ],
            homeRemedies: [
              "Rest quietly in a comfortable sitting position.",
              "Seek emergency medical services immediately."
            ],
            disclaimer: "This is a seeded sample report from SymptomSense and is not a professional medical diagnosis."
          },
          usedFallback: true,
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
        },
        {
          userId: userId,
          symptoms: "I have a stomach ache, cramping, and severe nausea since last night after eating takeout.",
          language: "English",
          patientContext: { age: 28, gender: "male" },
          aiResult: {
            possibleConditions: [
              { name: "Gastroenteritis (Stomach Flu)", likelihood: "high", description: "An intestinal infection marked by watery diarrhea, abdominal cramps, nausea or vomiting, and sometimes fever." },
              { name: "Food Poisoning", likelihood: "high", description: "Illness caused by eating contaminated food, usually manifesting within hours." }
            ],
            severity: "medium",
            precautions: [
              "Avoid solid food for the first few hours to let your stomach settle.",
              "Stay hydrated by sipping small amounts of water or electrolyte solution frequently.",
              "Avoid dairy, caffeine, and extremely sweet or fatty foods."
            ],
            seekDoctorIf: [
              "You cannot keep liquids down for more than 24 hours.",
              "Signs of severe dehydration appear (extreme thirst, dry mouth, little to no urination).",
              "You see blood in your vomit or bowel movements."
            ],
            homeRemedies: [
              "Sip ginger or peppermint tea to soothe nausea.",
              "Slowly reintroduce bland foods like bananas, rice, applesauce, and toast (BRAT diet).",
              "Rest in an upright or semi-reclined position to reduce acid reflux."
            ],
            disclaimer: "This is a seeded sample report from SymptomSense and is not a professional medical diagnosis."
          },
          usedFallback: true,
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
        }
      ];

      for (const report of demoReports) {
        await db.saveDocument('reports', report);
      }

      // Re-fetch reports to include newly seeded logs
      reports = await db.findDocuments('reports', { userId });
    }

    // 1. Filtering by severity
    if (severity) {
      reports = reports.filter(r => r.aiResult && r.aiResult.severity === severity);
    }

    // 2. Sorting by createdAt
    const isOldest = sort === 'oldest';
    reports.sort((a, b) => {
      const dateA = new Date(a.createdAt);
      const dateB = new Date(b.createdAt);
      return isOldest ? dateA - dateB : dateB - dateA;
    });

    // 3. Pagination (limit and skip)
    const offset = skip ? parseInt(skip, 10) : 0;
    const max = limit ? parseInt(limit, 10) : undefined;

    let paginatedReports = reports;
    if (max !== undefined) {
      paginatedReports = reports.slice(offset, offset + max);
    } else if (offset > 0) {
      paginatedReports = reports.slice(offset);
    }

    return res.json(paginatedReports);
  } catch (error) {
    console.error('Error fetching history:', error);
    return res.status(500).json({ error: 'Failed to retrieve history logs', details: error.message });
  }
});

// GET /api/history/:reportId
router.get('/:reportId', async (req, res) => {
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

    return res.json(report);
  } catch (error) {
    console.error('Error fetching report details:', error);
    return res.status(500).json({ error: 'Failed to retrieve report details', details: error.message });
  }
});

// DELETE /api/history/:reportId
router.delete('/:reportId', async (req, res) => {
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

    const deleted = await db.deleteDocument('reports', reportId);
    if (!deleted) {
      return res.status(500).json({ error: 'Failed to delete report' });
    }

    return res.json({ success: true, message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Error deleting report:', error);
    return res.status(500).json({ error: 'Failed to delete report', details: error.message });
  }
});

module.exports = router;
