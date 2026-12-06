#!/bin/sh
DB_PASSWORD=$(cat /run/secrets/mongo_root_password)
JWT_SECRET=$(cat /run/secrets/jwt_secret)
PORT=5001 MONGODB_URI="mongodb://admin:$DB_PASSWORD@db_container:27017/auth_db?authSource=admin" JWT_SECRET="$JWT_SECRET" node /app/auth-service/server.js &
PORT=5002 MONGODB_URI="mongodb://admin:$DB_PASSWORD@db_container:27017/orders_db?authSource=admin" JWT_SECRET="$JWT_SECRET" node /app/order-service/server.js &
wait

