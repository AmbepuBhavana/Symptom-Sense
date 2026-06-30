const express = require('express');
const router = express.Router();
const Anthropic = require('@anthropic-ai/sdk');
const db = require('../db');

// Helper to strip markdown fences and parse JSON
function parseCleanJSON(rawText) {
  let cleaned = rawText.trim();
  // Strip code fences if present (e.g. ```json ... ``` or ``` ... ```)
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/i, '');
    cleaned = cleaned.replace(/\n?```$/, '');
  }
  cleaned = cleaned.trim();
  return JSON.parse(cleaned);
}

// Comprehensive Local Keyword Fallback
function keywordFallback(symptomsText) {
  const text = symptomsText.toLowerCase();
  
  let conditions = [];
  let severity = 'low';
  let precautions = [];
  let seekDoctorIf = [];
  let homeRemedies = [];
  let disclaimer = 'This is an automated rule-based fallback response and does not substitute for professional medical advice.';

  // Check for critical/emergency symptoms first
  if (text.includes('chest pain') || text.includes('shortness of breath') || text.includes('difficulty breathing')) {
    severity = 'emergency';
    conditions = [
      { name: 'Angina or Suspected Cardiac Event', likelihood: 'high', description: 'Reduced blood flow to the heart muscle, potentially indicating a medical emergency.' },
      { name: 'Panic Attack', likelihood: 'medium', description: 'A sudden episode of intense fear that triggers severe physical reactions.' },
      { name: 'Pulmonary Embolism', likelihood: 'low', description: 'A blockage in one of the pulmonary arteries in your lungs.' }
    ];
    precautions = [
      'Stop all physical activity and sit down immediately.',
      'Loosen tight clothing.'
    ];
    seekDoctorIf = [
      'Chest pain radiates to your left arm, jaw, neck, or back.',
      'You experience dizziness, cold sweats, or vomiting.',
      'Shortness of breath does not resolve within a few minutes.'
    ];
    homeRemedies = [
      'Rest quietly in a comfortable position.',
      'Seek emergency medical services immediately.'
    ];
  } else if (text.includes('fever') || text.includes('cough') || text.includes('cold') || text.includes('sore throat')) {
    severity = 'medium';
    conditions = [
      { name: 'Common Cold / Viral Upper Respiratory Infection', likelihood: 'high', description: 'A common viral infection of the nose and throat.' },
      { name: 'Influenza (Flu)', likelihood: 'medium', description: 'A highly contagious viral infection affecting the respiratory system.' },
      { name: 'Strep Throat', likelihood: 'low', description: 'A bacterial infection causing inflammation and pain in the throat.' }
    ];
    precautions = [
      'Stay hydrated by drinking plenty of water or herbal tea.',
      'Get ample rest to help your body fight the infection.',
      'Avoid contact with others to prevent spreading the illness.'
    ];
    seekDoctorIf = [
      'Fever exceeds 103°F (39.4°C) or lasts more than 3 days.',
      'You experience difficulty swallowing or breathing.',
      'Symptoms worsen progressively.'
    ];
    homeRemedies = [
      'Warm salt water gargles for throat relief.',
      'Use a humidifier or inhale steam.',
      'Take over-the-counter fever reducers like acetaminophen if appropriate.'
    ];
  } else if (text.includes('nausea') || text.includes('vomiting') || text.includes('stomach ache')) {
    severity = 'medium';
    conditions = [
      { name: 'Gastroenteritis (Stomach Flu)', likelihood: 'high', description: 'Inflammation of the stomach and intestines, typically caused by a viral infection.' },
      { name: 'Food Poisoning', likelihood: 'medium', description: 'Illness caused by consuming food contaminated with bacteria, viruses, or toxins.' },
      { name: 'Indigestion / Acid Reflux', likelihood: 'medium', description: 'Discomfort in the upper abdomen, often related to eating habits.' }
    ];
    precautions = [
      'Sip small amounts of clear fluids (like water or electrolytes) frequently.',
      'Avoid solid food for a few hours until vomiting stops.',
      'Rest in an upright or slightly elevated position.'
    ];
    seekDoctorIf = [
      'Inability to keep liquids down for more than 24 hours.',
      'Signs of severe dehydration (dry mouth, little or no urination).',
      'Severe or sudden abdominal pain.'
    ];
    homeRemedies = [
      'Drink ginger or peppermint tea to soothe the stomach.',
      'Follow the BRAT diet (Bananas, Rice, Applesauce, Toast) once foods are tolerated.',
      'Avoid dairy, caffeine, and greasy foods.'
    ];
  } else if (text.includes('headache') || text.includes('dizziness') || text.includes('fatigue')) {
    severity = 'low';
    conditions = [
      { name: 'Tension Headache', likelihood: 'high', description: 'A mild to moderate pain that is often described as feeling like a tight band around the head.' },
      { name: 'Dehydration', likelihood: 'medium', description: 'A condition caused by the excessive loss of water from the body.' },
      { name: 'Migraine', likelihood: 'low', description: 'A neurological condition characterized by intense, throbbing headaches, often with nausea and light sensitivity.' }
    ];
    precautions = [
      'Drink a large glass of water immediately.',
      'Rest in a quiet, dark room.',
      'Reduce screen time.'
    ];
    seekDoctorIf = [
      'Headache is sudden and extremely severe (described as a thunderclap).',
      'Headache is accompanied by fever, stiff neck, confusion, or difficulty speaking.',
      'You experience fainting or persistent vertigo.'
    ];
    homeRemedies = [
      'Apply a cold compress to your forehead or neck.',
      'Practice deep breathing or meditation.',
      'Gentle head and neck massage.'
    ];
  } else if (text.includes('back pain') || text.includes('joint pain')) {
    severity = 'low';
    conditions = [
      { name: 'Muscle Strain', likelihood: 'high', description: 'Injury to a muscle or tendon, commonly due to overuse or improper lifting.' },
      { name: 'Osteoarthritis', likelihood: 'medium', description: 'Degenerative joint disease caused by wear and tear of joint cartilage.' }
    ];
    precautions = [
      'Avoid heavy lifting or strenuous bending.',
      'Apply ice for the first 48 hours, then switch to gentle heat.',
      'Maintain good posture.'
    ];
    seekDoctorIf = [
      'Pain is accompanied by numbness or weakness in limbs.',
      'Loss of bowel or bladder control (emergency).',
      'Pain is persistent and does not improve with rest.'
    ];
    homeRemedies = [
      'Rest, but avoid complete bed rest; gentle walking is helpful.',
      'Warm bath or heating pad.',
      'Over-the-counter pain relievers if needed.'
    ];
  } else if (text.includes('rash')) {
    severity = 'low';
    conditions = [
      { name: 'Contact Dermatitis', likelihood: 'high', description: 'An allergic reaction or irritation resulting from direct contact with a substance.' },
      { name: 'Eczema', likelihood: 'medium', description: 'A chronic skin condition causing red, itchy, and dry skin patches.' }
    ];
    precautions = [
      'Avoid scratching the affected area to prevent infection.',
      'Stop using any new soaps, lotions, or cosmetics.',
      'Wear loose-fitting cotton clothing.'
    ];
    seekDoctorIf = [
      'Rash spreads rapidly or covers a large portion of the body.',
      'Rash is accompanied by fever, joint pain, or swelling.',
      'Signs of infection like pus or red streaks appear.'
    ];
    homeRemedies = [
      'Apply cool compresses.',
      'Use calamine lotion or over-the-counter hydrocortisone cream.',
      'Take an oatmeal bath.'
    ];
  } else if (text.includes('anxiety') || text.includes('insomnia')) {
    severity = 'low';
    conditions = [
      { name: 'Stress / Temporary Anxiety', likelihood: 'high', description: 'A natural physical and mental reaction to life experiences.' },
      { name: 'Generalized Sleep Disturbance', likelihood: 'medium', description: 'Difficulty falling or staying asleep, often related to lifestyle factors.' }
    ];
    precautions = [
      'Limit caffeine, nicotine, and alcohol, especially in the evening.',
      'Establish a regular, relaxing bedtime routine.',
      'Practice mindfulness or grounding techniques.'
    ];
    seekDoctorIf = [
      'Anxiety interferes significantly with daily functioning.',
      'You experience panic attacks that occur frequently.',
      'Insomnia persists for more than a few weeks.'
    ];
    homeRemedies = [
      'Deep breathing exercises (4-7-8 technique).',
      'Listen to calming music or guided meditation.',
      'Keep screens out of the bedroom.'
    ];
  } else {
    // Generic Default Fallback
    conditions = [
      { name: 'General Fatigue or Mild Malaise', likelihood: 'high', description: 'A state of feeling generally unwell, tired, or lacking energy, possibly related to stress or sleep deprivation.' }
    ];
    precautions = [
      'Monitor symptoms closely for any new or worsening changes.',
      'Ensure adequate hydration and rest.'
    ];
    seekDoctorIf = [
      'Symptoms persist for more than 48-72 hours.',
      'New symptoms develop or existing ones worsen.'
    ];
    homeRemedies = [
      'Drink plenty of clear fluids.',
      'Maintain a balanced diet and get a full night of sleep.'
    ];
  }

  return {
    possibleConditions: conditions,
    severity,
    precautions,
    seekDoctorIf,
    homeRemedies,
    disclaimer
  };
}

// POST /api/analyze
router.post('/', async (req, res) => {
  const { symptoms, language, age, gender } = req.body;

  if (!symptoms) {
    return res.status(400).json({ error: 'Symptoms description is required' });
  }

  const selectedLanguage = language || 'English';
  const patientAge = age || req.user.age || 30;
  const patientGender = gender || req.user.gender || 'prefer_not_to_say';

  const systemPrompt = `You are a medical assistant AI. Analyze the symptoms provided and return ONLY a valid JSON object with no markdown, no explanation, no preamble. The JSON must follow this exact schema:
{
  "possibleConditions": [
    { "name": "string", "likelihood": "high|medium|low", "description": "string (1-2 sentences)" }
  ],
  "severity": "low|medium|high|emergency",
  "precautions": ["string"],
  "seekDoctorIf": ["string"],
  "homeRemedies": ["string"],
  "disclaimer": "string"
}
Severity guide: low = manageable at home, medium = see a doctor soon, high = see a doctor today, emergency = go to ER immediately.
Always include a disclaimer that this is not a substitute for professional medical advice.
Respond in ${selectedLanguage}.`;

  const userMessage = `Patient context: ${patientAge}-year-old ${patientGender}. Symptoms: ${symptoms}`;

  let aiResult = null;
  let usedFallback = false;

  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (apiKey && apiKey.trim() !== '' && apiKey !== 'your_anthropic_api_key_here') {
    try {
      const anthropic = new Anthropic({ apiKey });

      // First attempt
      const response = await anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1500,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }]
      });

      const text = response.content[0].text;
      
      try {
        aiResult = parseCleanJSON(text);
      } catch (parseError) {
        console.warn('First JSON parse failed, retrying with stricter prompt...', parseError.message);
        
        // Stricter retry prompt
        const retryResponse = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1500,
          system: 'You are a JSON formatter. Fix the previous output and return ONLY the raw JSON block. Do not include markdown code blocks, do not include any text other than the JSON.',
          messages: [
            { role: 'user', content: userMessage },
            { role: 'assistant', content: text },
            { role: 'user', content: `Your output was not valid JSON. Please correct it and output ONLY the valid JSON block satisfying the schema. Respond in ${selectedLanguage}.` }
          ]
        });

        const retryText = retryResponse.content[0].text;
        aiResult = parseCleanJSON(retryText);
      }
    } catch (apiError) {
      console.error('Claude API call failed, falling back to local analyzer:', apiError.message);
      usedFallback = true;
      aiResult = keywordFallback(symptoms);
    }
  } else {
    // No API key provided, fall back immediately
    console.log('No ANTHROPIC_API_KEY provided. Using local keyword fallback.');
    usedFallback = true;
    aiResult = keywordFallback(symptoms);
  }

  try {
    // Structure and save report
    const reportDoc = {
      userId: req.user.id, // Comes from auth middleware
      symptoms,
      language: selectedLanguage,
      patientContext: {
        age: parseInt(patientAge, 10),
        gender: patientGender
      },
      aiResult,
      usedFallback
    };

    const savedReport = await db.saveDocument('reports', reportDoc);

    return res.json({
      success: true,
      reportId: savedReport._id,
      aiResult,
      usedFallback
    });
  } catch (dbError) {
    console.error('Failed to save report to database:', dbError);
    return res.status(500).json({ error: 'Failed to save analysis report', details: dbError.message });
  }
});

module.exports = router;
