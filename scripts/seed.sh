#!/usr/bin/env bash
set -euo pipefail

docker compose exec api python manage.py seed_categories
