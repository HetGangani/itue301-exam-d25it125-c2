const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Central',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara Central',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

/**
 * Idempotently seeds hubs, one agent account, and collection indexes.
 */
const seedData = async () => {
  try {
    await connectDB();

    // Ensure collections and schema indexes (including Parcel compound index) exist
    await Customer.createCollection();
    await Hub.createCollection();
    await Parcel.createCollection();
    await Customer.syncIndexes();
    await Hub.syncIndexes();
    await Parcel.syncIndexes();

    // Seed hubs idempotently
    let hubsCreated = 0;
    for (const hubData of SEED_HUBS) {
      const existingHub = await Hub.findOne({
        name: hubData.name,
        city: hubData.city,
      });

      if (!existingHub) {
        await Hub.create(hubData);
        hubsCreated += 1;
      }
    }
    console.log(
      `[SEED] Hubs ready: ${SEED_HUBS.length} total checked, ${hubsCreated} created.`
    );

    // Seed agent account from environment variables (never hardcode secrets)
    const agentEmail = process.env.AGENT_EMAIL;
    const agentPassword = process.env.AGENT_PASSWORD;
    const agentName = process.env.AGENT_NAME || 'SwiftParcel Agent';
    const agentPhone = process.env.AGENT_PHONE || '';

    if (!agentEmail || !agentPassword) {
      throw new Error(
        'AGENT_EMAIL and AGENT_PASSWORD must be set in backend/.env to seed the agent account.'
      );
    }

    const existingAgent = await Customer.findOne({
      email: agentEmail.toLowerCase(),
    });

    if (!existingAgent) {
      const hashedPassword = await bcrypt.hash(agentPassword, 10);
      await Customer.create({
        name: agentName,
        email: agentEmail,
        password: hashedPassword,
        phone: agentPhone,
        role: 'agent',
      });
      console.log(`[SEED] Agent account created for ${agentEmail.toLowerCase()}.`);
    } else {
      console.log(`[SEED] Agent account already exists for ${agentEmail.toLowerCase()}.`);
    }
  } catch (error) {
    console.error(`[SEED] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
    console.log('[DB] Connection closed.');
  }
};

seedData();
