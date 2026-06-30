const express = require('express');
const router = express.Router();
const Anthropic = require('@anthropic-ai/sdk');

// POST /api/chat
router.post('/', async (req, res) => {
  const { messages, language, age, gender } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages history array is required and cannot be empty' });
  }

  const selectedLanguage = language || 'English';
  const patientAge = age || req.user.age || 30;
  const patientGender = gender || req.user.gender || 'prefer_not_to_say';

  const systemMessage = `You are a compassionate medical assistant AI helping a user understand their health symptoms in a conversational way. Do not diagnose definitively. Always recommend professional medical advice for serious concerns. Keep responses clear, empathetic, and concise. Respond in ${selectedLanguage}. Patient Context: ${patientAge}-year-old ${patientGender}.`;

  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (apiKey && apiKey.trim() !== '' && apiKey !== 'your_anthropic_api_key_here') {
    try {
      const anthropic = new Anthropic({ apiKey });

      // Clean messages list (only keep role and content to satisfy API)
      let formattedMessages = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      }));

      // Anthropic Messages API requires the first message to be from the 'user'
      while (formattedMessages.length > 0 && formattedMessages[0].role !== 'user') {
        formattedMessages.shift();
      }

      if (formattedMessages.length === 0) {
        throw new Error('No user messages found in history to send to Claude.');
      }

      const response = await anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 800,
        system: systemMessage,
        messages: formattedMessages
      });

      const reply = response.content[0].text;
      return res.json({ reply });
    } catch (apiError) {
      console.error('Claude Chat API call failed, falling back to offline response:', apiError.message);
      
      const lastUserMessage = messages[messages.length - 1].content.toLowerCase();
      const replyText = getOfflineChatReply(lastUserMessage);
      return res.json({ reply: replyText, usedFallback: true });
    }
  } else {
    console.log('No ANTHROPIC_API_KEY provided for Chat. Using offline fallback response.');
    
    // Check user's last message to provide a tailored simulated reply based on their requirement
    const lastUserMessage = messages[messages.length - 1].content.toLowerCase();
    const replyText = getOfflineChatReply(lastUserMessage);

    return res.json({ reply: replyText, usedFallback: true });
  }
});

// Helper function to return custom responses based on user queries when offline
function getOfflineChatReply(lastUserMessage) {
  const msg = lastUserMessage.toLowerCase();

  // 1. Greetings
  if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey')) {
    return "Hello! I am the offline chatbot assistant. How can I help you? Since my AI connection is offline, my responses are pre-programmed. Try checking your symptoms in the main Symptom Checker tab!";
  }

  // 2. Health Tips / Advice
  if (msg.includes('tip') || msg.includes('tips') || msg.includes('advice') || msg.includes('suggestion')) {
    return "Here are some general wellness tips to help maintain good health:\n\n" +
           "1. **Stay Hydrated**: Drink at least 8-10 glasses of water daily to support all bodily functions.\n" +
           "2. **Prioritize Rest**: Aim for 7-9 hours of restful sleep each night to help your body heal and repair.\n" +
           "3. **Eat a Balanced Diet**: Fuel your body with fruits, vegetables, whole grains, and lean proteins.\n" +
           "4. **Exercise Regularly**: Engage in at least 30 minutes of moderate activity, like walking, most days of the week.\n" +
           "5. **Practice Hygiene**: Wash your hands frequently for 20 seconds to prevent the spread of germs.\n\n" +
           "*Note: These are general wellness tips. If you are experiencing specific symptoms, please use the Check Symptoms tab or consult a healthcare professional.*";
  }

  // 3. Emergency / Critical Symptoms
  if (msg.includes('chest pain') || msg.includes('shortness of breath') || msg.includes('breathing') || msg.includes('choking')) {
    return "WARNING: Shortness of breath, chest pain, or breathing difficulties can indicate a severe medical emergency (such as a heart attack or pulmonary embolism). Please stop all physical activity and seek emergency medical services (such as visiting the nearest ER) immediately.";
  }

  // 4. Fever / Cough / Cold / Sore Throat
  if (msg.includes('fever') || msg.includes('temperature') || msg.includes('cough') || msg.includes('cold') || msg.includes('sore throat') || msg.includes('flu') || msg.includes('sneez')) {
    return "Fever, coughing, and a sore throat are typical symptoms of respiratory infections like the common cold, flu, or strep throat.\n\n" +
           "**OTC Options & Supportive Care:**\n" +
           "- *Fever/Aches*: Acetaminophen (Paracetamol) or Ibuprofen can help reduce fever and body aches.\n" +
           "- *Cough*: Expectorants (Guaifenesin) to thin mucus, or suppressants (Dextromethorphan) for dry coughs.\n" +
           "- *Sore Throat*: Lozenges or warm saline gargles. *Note: Prescription antibiotics (like Penicillin) require a doctor's consultation and are only effective for bacterial infections (like Strep), not viruses.*\n\n" +
           "**Foods & Diet Advice:**\n" +
           "- *To Consume*: Warm broths (chicken or vegetable soup), citrus fruits (Vitamin C), garlic, ginger, and herbal teas with honey (avoid honey for infants under 1 year).\n" +
           "- *To Avoid*: Dairy (may thicken mucus), sugary drinks, cold/iced foods, and caffeine.\n\n" +
           "**General Care**: Get plenty of rest and stay well hydrated. Seek medical care if your fever exceeds 103°F (39.4°C) or lasts more than 3 days.";
  }

  // 5. Nausea / Vomiting / Stomach ache / Diarrhea
  if (msg.includes('nausea') || msg.includes('vomit') || msg.includes('stomach') || msg.includes('diarrhea') || msg.includes('belly') || msg.includes('cramp') || msg.includes('food poisoning')) {
    return "Stomach aches, nausea, vomiting, or diarrhea are common signs of gastroenteritis (stomach flu) or food poisoning.\n\n" +
           "**OTC Options & Supportive Care:**\n" +
           "- *Dehydration*: Oral Rehydration Salts (ORS) or electrolyte solutions are critical to restore lost fluids and salts.\n" +
           "- *Stomach Acid/Upset*: Antacids (Calcium Carbonate) or Bismuth Subsalicylate (Pepto-Bismol) can soothe mild indigestion.\n" +
           "- *Diarrhea*: Loperamide (Imodium) can help control diarrhea (do not use if you have a high fever or bloody stools). *Note: Prescription anti-vomiting drugs (like Ondansetron) require doctor evaluation.*\n\n" +
           "**Foods & Diet Advice:**\n" +
           "- *To Consume*: Follow the BRAT diet (Bananas, Rice, Applesauce, Toast), clear broths, oatmeal, plain crackers, and ginger or peppermint tea.\n" +
           "- *To Avoid*: Spicy, greasy, or fatty foods, dairy, caffeine, alcohol, and high-fiber raw vegetables.\n\n" +
           "**General Care**: Sip small amounts of fluids frequently rather than gulping. See a doctor if vomiting persists for over 24 hours or if you experience severe abdominal pain.";
  }

  // 6. Headache / Dizziness / Fatigue
  if (msg.includes('headache') || msg.includes('migraine') || msg.includes('dizz') || msg.includes('fatigue') || msg.includes('tired') || msg.includes('exhaust')) {
    return "Headaches, fatigue, and dizziness can be caused by tension, lack of sleep, screen strain, or dehydration.\n\n" +
           "**OTC Options & Supportive Care:**\n" +
           "- *Pain Relief*: Acetaminophen, Ibuprofen, or Aspirin (avoid Aspirin in children and teens due to Reye's syndrome risk).\n" +
           "- *Migraines*: Over-the-counter migraine remedies containing Acetaminophen, Aspirin, and Caffeine. *Note: Migraine-specific prescription medications (like Triptans) require a doctor's prescription.*\n\n" +
           "**Foods & Diet Advice:**\n" +
           "- *To Consume*: Drink plenty of water and coconut water (electrolytes). Eat magnesium-rich foods (almonds, spinach, pumpkin seeds), bananas (potassium), and hydrating foods (watermelon, cucumber).\n" +
           "- *To Avoid*: Aged cheeses, processed meats (containing nitrates), artificial sweeteners, alcohol, and excessive caffeine.\n\n" +
           "**General Care**: Rest in a quiet, dark room. Seek immediate medical attention if the headache is sudden and extremely severe (thunderclap headache) or accompanied by a stiff neck, fever, or confusion.";
  }

  // 7. General Pain / Hurt
  if (msg.includes('pain') || msg.includes('hurt') || msg.includes('ache') || msg.includes('sore')) {
    return "Pain is your body's signal that something needs attention. If you are experiencing muscle strain, joint soreness, or localized pain:\n\n" +
           "**OTC Options & Supportive Care:**\n" +
           "- *Pain & Inflammation*: NSAIDs (Ibuprofen, Naproxen) to reduce swelling, or Acetaminophen for general pain relief.\n" +
           "- *Topical Relief*: Menthol, Methyl Salicylate, or Diclofenac (voltaren) gels applied directly to sore joints/muscles.\n\n" +
           "**Foods & Diet Advice:**\n" +
           "- *To Consume*: Focus on anti-inflammatory foods. Eat berries (blueberries, strawberries), fatty fish (salmon, mackerel for Omega-3), leafy greens, turmeric, and ginger.\n" +
           "- *To Avoid*: Highly processed foods, refined sugars, trans fats, and excess red meat, which can promote inflammation.\n\n" +
           "**General Care**: Rest the affected area. Use ice (for acute injuries/first 48 hours) or gentle heat (for chronic stiffness). See a physician if pain is severe or accompanied by numbness.";
  }

  // 8. Skin / Rash / Itch
  if (msg.includes('rash') || msg.includes('itch') || msg.includes('skin') || msg.includes('eczema') || msg.includes('allergy')) {
    return "Skin rashes or itching are frequently caused by contact dermatitis (allergic reaction), hives, or eczema.\n\n" +
           "**OTC Options & Supportive Care:**\n" +
           "- *Itch Relief*: Oral antihistamines (Cetirizine, Loratadine, or Fexofenadine) to block allergic responses.\n" +
           "- *Topical Soothing*: 1% Hydrocortisone cream or Calamine lotion to reduce swelling and itching.\n\n" +
           "**Foods & Diet Advice:**\n" +
           "- *To Consume*: Anti-inflammatory foods, foods rich in Vitamin E (avocados, sunflower seeds), and green tea (rich in antioxidants).\n" +
           "- *To Avoid*: Common food allergens if you suspect a food-related allergy (nuts, eggs, shellfish, dairy), and processed sugary treats.\n\n" +
           "**General Care**: Do not scratch the rash to prevent bacterial infections. Wear loose-fitting cotton clothing and take cool oatmeal baths. Consult a doctor if the rash spreads rapidly or is accompanied by fever.";
  }

  // 9. Stress / Anxiety / Sleep / Insomnia
  if (msg.includes('stress') || msg.includes('anxiety') || msg.includes('sleep') || msg.includes('insomnia') || msg.includes('worry')) {
    return "Anxiety, stress, and sleep disturbances (insomnia) are closely linked.\n\n" +
           "**OTC Options & Supportive Care:**\n" +
           "- *Sleep Assistance*: Melatonin supplements (short-term use for sleep cycle regulation) or herbal remedies like Valerian Root and Chamomile.\n" +
           "- *Note: Prescription sleep aids or anti-anxiety medications (such as Benzodiazepines or SSRIs) require a careful evaluation and prescription from a doctor or psychiatrist.*\n\n" +
           "**Foods & Diet Advice:**\n" +
           "- *To Consume*: Warm milk, chamomile or lavender tea, tart cherry juice (contains natural melatonin), almonds, and tryptophan-rich foods (turkey, eggs, bananas).\n" +
           "- *To Avoid*: Caffeine in the afternoon/evening, heavy or greasy meals close to bedtime, and alcohol (which disrupts sleep architecture).\n\n" +
           "**General Care**: Practice slow, deep breathing (4-7-8 method), establish a relaxing screen-free bedtime routine, and keep physical activity to daytime hours.";
  }

  // 10. Default Offline Fallback response
  return "I am currently running in offline fallback mode because no AI API key is configured. " +
         "Based on your query, you can use the primary 'Check Symptoms' tab for a detailed rule-based analysis of specific conditions, or consult a healthcare professional for clinical advice.";
}

module.exports = router;
