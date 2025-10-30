#!/bin/bash
# Setup cron job for auto-logout at midnight IST (18:30 UTC = 00:00 IST)

CRON_CMD="30 18 * * * cd /app/backend && /usr/bin/python3 /app/backend/auto_logout_cron.py >> /var/log/auto_logout.log 2>&1"

# Add to crontab if not already present
(crontab -l 2>/dev/null | grep -v "auto_logout_cron"; echo "$CRON_CMD") | crontab -

echo "Cron job installed successfully. Will run at 00:00 IST (18:30 UTC) daily."
echo "Current crontab:"
crontab -l
