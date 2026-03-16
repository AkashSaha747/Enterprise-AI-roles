const { S3Client } = require('@aws-sdk/client-s3');

let s3Client = null;

const initS3 = () => {
  if (!process.env.R2_ACCESS_KEY_ID || !process.env.R2_ENDPOINT) {
    return null;
  }

  s3Client = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
    forcePathStyle: true,
  });

  return s3Client;
};

const getS3 = () => s3Client;

module.exports = { initS3, getS3 };
