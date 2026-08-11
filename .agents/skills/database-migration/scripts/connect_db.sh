#!/usr/bin/env bash
set -euo pipefail

echo "Database connection helper"
echo "--------------------------"
echo "This script is intentionally non-destructive."
echo "Set your environment variables before using a real client:"
echo "  DB_HOST"
echo "  DB_PORT"
echo "  DB_NAME"
echo "  DB_USER"
echo ""
echo "Example:"
echo "  export DB_HOST=localhost"
echo "  export DB_PORT=5432"
echo "  export DB_NAME=mydb"
echo "  export DB_USER=myuser"
echo ""
echo "Then connect with your preferred client (psql, mysql, migration tool, etc.)."
