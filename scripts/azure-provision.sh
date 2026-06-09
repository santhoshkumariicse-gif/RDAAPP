#!/usr/bin/env bash
set -euo pipefail

# Simple Azure CLI script to provision an Azure Database for PostgreSQL (Flexible Server)
# Usage:
#   Edit variables below or pass them as env vars, then run:
#     bash scripts/azure-provision.sh

RESOURCE_GROUP="${RESOURCE_GROUP:-lorrybook-rg}"
LOCATION="${LOCATION:-eastus}"
SERVER_NAME="${SERVER_NAME:-lorrybook-psql}"
ADMIN_USER="${ADMIN_USER:-appuser}"
# IMPORTANT: Replace the default password with something secure if you keep this script.
ADMIN_PASSWORD="${ADMIN_PASSWORD:-R!9fK2x7#sLq4Vb8zUe3Tn6Y}"
DB_NAME="${DB_NAME:-lorrydb}"
# ALLOWED_IP set to your public IP. Use 0.0.0.0 to allow all (not recommended).
ALLOWED_IP="${ALLOWED_IP:-0.0.0.0}"

echo "Resource Group: $RESOURCE_GROUP"
echo "Location: $LOCATION"
echo "Server: $SERVER_NAME"

echo "Creating resource group..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"

echo "Creating Azure Database for PostgreSQL (Flexible Server)..."
az postgres flexible-server create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$SERVER_NAME" \
  --admin-user "$ADMIN_USER" \
  --admin-password "$ADMIN_PASSWORD" \
  --sku-name Standard_B1ms \
  --location "$LOCATION" \
  --version 15 \
  --public-access all

echo "Creating database '$DB_NAME'..."
az postgres flexible-server db create \
  --resource-group "$RESOURCE_GROUP" \
  --server-name "$SERVER_NAME" \
  --database-name "$DB_NAME"

echo "Creating firewall rule to allow IP: $ALLOWED_IP"
az postgres flexible-server firewall-rule create \
  --resource-group "$RESOURCE_GROUP" \
  --server-name "$SERVER_NAME" \
  --name allowClient \
  --start-ip-address "$ALLOWED_IP" \
  --end-ip-address "$ALLOWED_IP"

CONN_STRING="postgresql://${ADMIN_USER}:${ADMIN_PASSWORD}@${SERVER_NAME}.postgres.database.azure.com:5432/${DB_NAME}?schema=public&sslmode=require"

echo ""
echo "=== Done ==="
echo "Use this Prisma-ready connection string (set as DATABASE_URL):"
echo "$CONN_STRING"

echo "Tip: set DIRECT_URL the same without ?schema query if needed."
