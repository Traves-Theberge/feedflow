#!/bin/bash

# FeedFlow Startup Script
# Usage: ./start.sh [api|web|all]

set -e

MODE=${1:-all}

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}FeedFlow Startup${NC}"
echo "================================"

# Build schema if not built
if [ ! -d "packages/schema/dist" ]; then
    echo "Building schema package..."
    pnpm --filter @feedflow/schema build
fi

case $MODE in
    api)
        echo -e "${GREEN}Starting API server...${NC}"
        echo "API will be at: http://localhost:8787"
        pnpm dev:api
        ;;
    web)
        echo -e "${GREEN}Starting Web dashboard...${NC}"
        echo "Dashboard will be at: http://localhost:3000"
        echo ""
        echo "NOTE: API must be running for dashboard to work!"
        pnpm dev:web
        ;;
    all)
        echo -e "${GREEN}Starting API and Web servers...${NC}"
        echo ""
        echo "API:       http://localhost:8787"
        echo "Dashboard: http://localhost:3000"
        echo ""
        echo "Press Ctrl+C to stop all servers"
        echo ""

        # Start API in background
        pnpm dev:api &
        API_PID=$!

        # Wait for API to be ready
        echo "Waiting for API to start..."
        sleep 8

        # Start Web
        pnpm dev:web &
        WEB_PID=$!

        # Wait for any process to exit
        wait
        ;;
    *)
        echo "Usage: ./start.sh [api|web|all]"
        echo ""
        echo "  api  - Start only the API server (port 8787)"
        echo "  web  - Start only the Web dashboard (port 3000)"
        echo "  all  - Start both (default)"
        exit 1
        ;;
esac
