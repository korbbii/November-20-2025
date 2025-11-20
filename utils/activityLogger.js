'use strict';

const { Log } = require('../models');

const debugEnabled = process.env.NODE_ENV !== 'production';

const debugLog = (...args) => {
  if (debugEnabled) {
    console.log('[ActivityLog]', ...args);
  }
};

const getActorDetails = source => {
  if (!source) {
    return { name: 'System', role: 'system' };
  }

  if (source.user) {
    return { name: source.user.name, role: source.user.role };
  }

  if (source.session && source.session.userName) {
    return { name: source.session.userName, role: source.session.userRole };
  }

  return { name: 'System', role: 'system' };
};

const recordLog = async ({ title, description, userName, userRole, metadata = {} }) => {
  try {
    if (!title || !description) {
      debugLog('Skipped log creation because title/description missing');
      return;
    }

    const entry = await Log.create({
      title,
      description,
      userName: userName || 'System',
      userRole: (userRole || 'system').toLowerCase(),
      metadata
    });

    debugLog('Created log entry', {
      id: entry.id,
      title: entry.title,
      userName: entry.userName,
      userRole: entry.userRole,
      timestamp: entry.createdAt
    });

    return entry;
  } catch (error) {
    console.error('Activity log error:', error);
    throw error;
  }
};

const recordLogFromRequest = async (req, payload) => {
  const actor = getActorDetails(req);
  return recordLog({
    ...payload,
    userName: actor.name,
    userRole: actor.role
  });
};

module.exports = {
  recordLog,
  recordLogFromRequest
};