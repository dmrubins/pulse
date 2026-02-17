#!/usr/bin/env bash
# exit on error
set -o errexit

echo "Building Client..."
cd client
npm install
npm run build

echo "Building Server..."
cd ../server
npm install

echo "Generate Prisma Client..."
npx prisma generate
