#!/usr/bin/env python3
"""
Backend API wrapper - runs the School ERP tRPC server
This replaces the default FastAPI server with the School ERP Express/tRPC server
"""
import subprocess
import sys
import os

os.chdir("/app")

# Run the School ERP backend server using tsx
cmd = ["npx", "tsx", "backend-api/server.ts"]
subprocess.run(cmd, check=True)
