#!/bin/sh
SECRETS_DIR=${SECRETS_DIR:-/run/secrets}
DB_HOST=${DB_HOST:-db_container}
DB_PASSWORD=$(cat "$SECRETS_DIR/mongo_root_password")
JWT_SECRET=$(cat "$SECRETS_DIR/jwt_secret")
PORT=5001 MONGODB_URI="mongodb://admin:$DB_PASSWORD@$DB_HOST:27017/auth_db?authSource=admin" JWT_SECRET="$JWT_SECRET" node /app/auth-service/server.js &
PORT=5002 MONGODB_URI="mongodb://admin:$DB_PASSWORD@$DB_HOST:27017/orders_db?authSource=admin" JWT_SECRET="$JWT_SECRET" node /app/order-service/server.js &
wait
