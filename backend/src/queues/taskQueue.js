const { Queue } = require('bullmq');
const IORedis = require('ioredis');
const config = require('../config');
const logger = require('../utils/logger');

const connection = new IORedis(config.redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

connection.on('error', (err) => {
  logger.error(`Redis connection error: ${err.message}`);
});

connection.on('connect', () => {
  logger.info('Connected to Redis for task queue');
});

const taskQueue = new Queue('task-processing', { connection });

/**
 * Add a task job to the processing queue
 * @param {Object} jobData - { taskId, operation, inputText }
 * @returns {Promise<Object>} - The created job
 */
const addTaskJob = async (jobData) => {
  const job = await taskQueue.add('process-task', jobData, {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  });

  logger.info(`Job ${job.id} added to queue for task ${jobData.taskId}`);
  return job;
};

module.exports = { taskQueue, addTaskJob };
