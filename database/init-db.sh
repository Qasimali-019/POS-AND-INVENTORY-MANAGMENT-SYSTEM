#!/bin/bash
# init-db.sh: This script will be executed when the MSSQL container starts.


echo "Waiting for SQL Server to start..."
sleep 30

BACKUP_FILE="/var/opt/mssql/database/POSSystem.bak"
DATABASE_NAME="POSSystem"

# Check if the backup file exists
if [ -f "$BACKUP_FILE" ]; then
  echo "Backup file found: $BACKUP_FILE"
  # Restore the database using the sqlcmd utility
  /opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P $SA_PASSWORD -Q "RESTORE DATABASE [$DATABASE_NAME] FROM DISK = N'$BACKUP_FILE' WITH FILE = 1, NOUNLOAD, REPLACE, STATS = 10"
else
  echo "Backup file not found: $BACKUP_FILE"
  exit 1
fi

# Run any SQL scripts (e.g., schema creation, seeding data)
for sql_file in /var/opt/mssql/database/*.sql; do
  if [ -f "$sql_file" ]; then
    echo "Running SQL script: $sql_file"
    /opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P $SA_PASSWORD -d $DATABASE_NAME -i $sql_file
  fi
done

echo "Database restore and SQL script execution complete."
