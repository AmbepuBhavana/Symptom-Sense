const dns = require('dns');
// Bypass local router DNS failures for MongoDB Atlas SRV resolution
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Import Mongoose Models (for buffered operations)
const User = require('./models/User');
const UserReport = require('./models/UserReport');

let isFallback = false;
const FALLBACK_DIR = path.join(__dirname, 'data');
const FALLBACK_PATH = path.join(FALLBACK_DIR, 'fallback.json');

// Ensure fallback folder and file exist
if (!fs.existsSync(FALLBACK_DIR)) {
  fs.mkdirSync(FALLBACK_DIR, { recursive: true });
}

const defaultSeed = {
  users: [
    {
      _id: "seeded-user-rahul-123",
      name: "Rahul Kumar",
      email: "rahul@example.com",
      passwordHash: "$2a$10$X86P7.xUp2N/69D1PjZ3n.sP8qRbeHwF76bV3XjCenD4gKzKj3332", // hash of 'password123'
      age: 28,
      gender: "male",
      createdAt: "2026-06-10T12:00:00.000Z"
    }
  ],
  reports: [
    {
      _id: "seeded-report-1",
      userId: "seeded-user-rahul-123",
      symptoms: "I have a mild sore throat, sneezing, and runny nose since yesterday morning.",
      language: "English",
      patientContext: {
        age: 28,
        gender: "male"
      },
      aiResult: {
        possibleConditions: [
          {
            name: "Common Cold",
            likelihood: "high",
            description: "A mild viral infection of the nose and throat."
          },
          {
            name: "Allergic Rhinitis",
            likelihood: "medium",
            description: "Inflammation in the nose caused by allergens like pollen or dust."
          }
        ],
        severity: "low",
        precautions: [
          "Stay warm and avoid sudden changes in temperature.",
          "Drink plenty of water, broth, or decaffeinated tea.",
          "Wash your hands frequently to avoid spreading germs."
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
      createdAt: "2026-06-10T14:30:00.000Z"
    },
    {
      _id: "seeded-report-2",
      userId: "seeded-user-rahul-123",
      symptoms: "I have a sudden dull headache, mild fatigue, and I feel slightly dehydrated.",
      language: "English",
      patientContext: {
        age: 28,
        gender: "male"
      },
      aiResult: {
        possibleConditions: [
          {
            name: "Tension Headache",
            likelihood: "high",
            description: "A common type of headache triggered by stress, fatigue, or muscle strain."
          },
          {
            name: "Dehydration Headache",
            likelihood: "medium",
            description: "Head pain resulting from the body not having enough fluids."
          }
        ],
        severity: "low",
        precautions: [
          "Drink a large glass of water or electrolyte drink immediately.",
          "Take a break from screen activities (computer, phone).",
          "Rest in a quiet, dark room if possible."
        ],
        seekDoctorIf: [
          "The headache is sudden and extremely severe ('thunderclap' headache).",
          "Accompanied by neck stiffness, fever, confusion, or visual loss.",
          "Headache occurs after a head injury."
        ],
        homeRemedies: [
          "Apply a cold compress to the forehead or temples.",
          "Massage neck and shoulder muscles gently.",
          "Perform deep breathing exercises."
        ],
        disclaimer: "This is a seeded sample report from SymptomSense and is not a professional medical diagnosis."
      },
      usedFallback: true,
      createdAt: "2026-06-11T09:15:00.000Z"
    }
  ]
};

if (!fs.existsSync(FALLBACK_PATH)) {
  fs.writeFileSync(FALLBACK_PATH, JSON.stringify(defaultSeed, null, 2));
}

function readFallbackFile() {
  try {
    const data = fs.readFileSync(FALLBACK_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return defaultSeed;
  }
}

function writeFallbackFile(data) {
  fs.writeFileSync(FALLBACK_PATH, JSON.stringify(data, null, 2));
}

async function connectDB() {
  const mongoURI = process.env.MONGO_URI;
  if (!mongoURI) {
    console.log('MONGO_URI not found in env. Falling back to local file-based database.');
    isFallback = true;
    return;
  }

  const timeoutMs = 3000;
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`MongoDB connection timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    await Promise.race([
      mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: timeoutMs,
        connectTimeoutMS: timeoutMs,
        socketTimeoutMS: timeoutMs
      }),
      timeoutPromise
    ]);

    console.log('Successfully connected to MongoDB.');

    // Seed live MongoDB if empty
    const usersCount = await User.countDocuments();
    if (usersCount === 0) {
      console.log('MongoDB users collection is empty. Seeding mock sample data...');
      const seededUserId = new mongoose.Types.ObjectId('60d21b4667d0d8992e610c85');
      
      const seedUser = {
        _id: seededUserId,
        name: "Rahul Kumar",
        email: "rahul@example.com",
        passwordHash: "$2a$10$X86P7.xUp2N/69D1PjZ3n.sP8qRbeHwF76bV3XjCenD4gKzKj3332", // hash of 'password123'
        age: 28,
        gender: "male",
        createdAt: new Date("2026-06-10T12:00:00.000Z")
      };
      
      const userDoc = new User(seedUser);
      await userDoc.save();
      
      const seedReports = defaultSeed.reports.map((rep, idx) => ({
        _id: new mongoose.Types.ObjectId(idx === 0 ? '60d21b4667d0d8992e610c86' : '60d21b4667d0d8992e610c87'),
        userId: seededUserId,
        symptoms: rep.symptoms,
        language: rep.language,
        patientContext: rep.patientContext,
        aiResult: rep.aiResult,
        usedFallback: rep.usedFallback,
        createdAt: new Date(rep.createdAt)
      }));
      
      await UserReport.insertMany(seedReports);
      console.log('MongoDB mock sample database seeded successfully.');
    }
  } catch (error) {
    console.error('MongoDB connection failed. Falling back to local file-based database.', error.message);
    isFallback = true;
  }
}

// Helpers
async function getCollection(name) {
  if (isFallback) {
    const db = readFallbackFile();
    return db[name] || [];
  } else {
    if (name === 'users') {
      return await User.find({}).lean();
    } else if (name === 'reports') {
      return await UserReport.find({}).lean();
    }
    return [];
  }
}

async function saveDocument(collection, doc) {
  const timestamp = new Date();
  if (isFallback) {
    const db = readFallbackFile();
    if (!db[collection]) {
      db[collection] = [];
    }

    if (!doc._id) {
      doc._id = uuidv4();
    }
    if (!doc.createdAt) {
      doc.createdAt = timestamp.toISOString();
    }

    const index = db[collection].findIndex(item => String(item._id) === String(doc._id));
    if (index !== -1) {
      db[collection][index] = { ...db[collection][index], ...doc };
    } else {
      db[collection].push(doc);
    }

    writeFallbackFile(db);
    return doc;
  } else {
    // MongoDB mode
    if (!doc.createdAt) {
      doc.createdAt = timestamp;
    }
    
    const cleanDoc = { ...doc };
    
    if (collection === 'users') {
      if (cleanDoc._id) {
        const updated = await User.findByIdAndUpdate(cleanDoc._id, cleanDoc, { upsert: true, new: true }).lean();
        return updated;
      } else {
        const userInst = new User(cleanDoc);
        const saved = await userInst.save();
        return saved.toObject();
      }
    } else if (collection === 'reports') {
      if (cleanDoc._id) {
        const updated = await UserReport.findByIdAndUpdate(cleanDoc._id, cleanDoc, { upsert: true, new: true }).lean();
        return updated;
      } else {
        const reportInst = new UserReport(cleanDoc);
        const saved = await reportInst.save();
        return saved.toObject();
      }
    }
    return doc;
  }
}

async function findDocuments(collection, query = {}) {
  if (isFallback) {
    const db = readFallbackFile();
    const list = db[collection] || [];
    return list.filter(item => {
      for (const key in query) {
        if (query[key] !== undefined) {
          // Normalize matching values (like IDs)
          if (String(item[key]) !== String(query[key])) {
            return false;
          }
        }
      }
      return true;
    });
  } else {
    // MongoDB mode. Format query properties
    const formattedQuery = { ...query };
    if (formattedQuery._id) {
      formattedQuery._id = String(formattedQuery._id);
    }
    
    if (collection === 'users') {
      return await User.find(formattedQuery).lean();
    } else if (collection === 'reports') {
      return await UserReport.find(formattedQuery).lean();
    }
    return [];
  }
}

async function deleteDocument(collection, id) {
  if (isFallback) {
    const db = readFallbackFile();
    if (!db[collection]) return false;
    const initialLength = db[collection].length;
    db[collection] = db[collection].filter(item => String(item._id) !== String(id));
    writeFallbackFile(db);
    return db[collection].length < initialLength;
  } else {
    let result;
    if (collection === 'users') {
      result = await User.findByIdAndDelete(id);
    } else if (collection === 'reports') {
      result = await UserReport.findByIdAndDelete(id);
    }
    return !!result;
  }
}

function getIsFallback() {
  return isFallback;
}

module.exports = {
  connectDB,
  getCollection,
  saveDocument,
  findDocuments,
  deleteDocument,
  getIsFallback
};
