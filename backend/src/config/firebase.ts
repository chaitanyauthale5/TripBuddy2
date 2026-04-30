import * as admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

export const initFirebase = () => {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  
  if (!serviceAccountPath) {
    console.error('FIREBASE_SERVICE_ACCOUNT_PATH is not set in .env');
    process.exit(1);
  }

  const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);

  if (!fs.existsSync(resolvedPath)) {
    console.error(`Firebase Service Account key file missing at: ${resolvedPath}`);
    console.error(`Please paste the contents of your JSON file into src/config/serviceAccountKey.json`);
    process.exit(1);
  }

  try {
    const serviceAccount = require(resolvedPath);
    
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log('Firebase Admin SDK initialized successfully.');
  } catch (error) {
    console.error('Failed to initialize Firebase Admin SDK:', error);
    process.exit(1);
  }
};

export default admin;
