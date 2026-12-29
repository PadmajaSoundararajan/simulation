#!/usr/bin/env python3
"""
Package Journey Digital Twin - HTTP Server
Serves frontend and handles /step/<stage_id> API endpoints

Scope: M5-F8 only (11 stages)
Excluded: R1-R4, M1-M4 (return 404 or redirect to m5)
"""

import os
import sys
import json
import csv
from datetime import datetime
from pathlib import Path
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import argparse

# Configuration
DEFAULT_HOST = '0.0.0.0'
DEFAULT_PORT = 8000
WEB_DIR = Path(__file__).parent / 'web'

# Valid stages (M5-F8)
VALID_STAGES = ['m5', 'm6', 'm7', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8']

# Excluded upstream stages (redirect to m5)
EXCLUDED_STAGES = ['r1', 'r2', 'r3', 'r4', 'm1', 'm2', 'm3', 'm4']

# Stage metadata
STAGE_INFO = {
    'm5': {'title': 'Plane Arrival & ULD Dock', 'led': 'GREEN'},
    'm6': {'title': 'Unload, Scan, RFID & Screening', 'led': 'GREEN'},
    'm7': {'title': 'ATLAS Ground Move', 'led': 'GREEN'},
    'f1': {'title': 'Destination Sort', 'led': 'GREEN'},
    'f2': {'title': 'Territory A/B/C', 'led': 'GREEN'},
    'f3': {'title': 'Route Optimization', 'led': 'AMBER'},
    'f4': {'title': 'Time Window / Known Closed', 'led': 'AMBER'},
    'f5': {'title': 'Package-Car Load', 'led': 'GREEN'},
    'f6': {'title': 'Dispatch', 'led': 'GREEN'},
    'f7': {'title': 'Delivery Instruction', 'led': 'AMBER'},
    'f8': {'title': 'Delivery Completion', 'led': 'GREEN'},
}

# Visits log file
VISITS_FILE = Path(__file__).parent / 'visits.csv'


class TwinHTTPHandler(SimpleHTTPRequestHandler):
    """Custom HTTP handler for Package Journey Twin"""

    def __init__(self, *args, **kwargs):
        # Set web directory as root
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    def do_GET(self):
        """Handle GET requests"""
        parsed = urlparse(self.path)
        path = parsed.path.rstrip('/')

        # API: /step/<stage_id>
        if path.startswith('/step/'):
            self.handle_step(path[6:])  # Remove '/step/' prefix
            return

        # API: /stages - List all valid stages
        if path == '/stages':
            self.send_json({
                'valid_stages': VALID_STAGES,
                'excluded_stages': EXCLUDED_STAGES,
                'stages': STAGE_INFO
            })
            return

        # API: /health - Health check
        if path == '/health':
            self.send_json({'status': 'ok', 'timestamp': datetime.now().isoformat()})
            return

        # Serve static files from web directory
        super().do_GET()

    def handle_step(self, stage_id: str):
        """Handle /step/<stage_id> endpoint"""
        stage_id = stage_id.lower().strip()

        # Check if excluded stage (redirect to m5)
        if stage_id in EXCLUDED_STAGES:
            self.send_response(302)
            self.send_header('Location', '/step/m5')
            self.send_header('X-Redirect-Reason', f'Stage {stage_id} excluded, redirecting to m5')
            self.end_headers()
            self.log_visit(stage_id, 'redirect_to_m5')
            return

        # Check if valid stage
        if stage_id not in VALID_STAGES:
            self.send_error_json(404, f'Invalid stage: {stage_id}', {
                'valid_stages': VALID_STAGES,
                'hint': 'Use /stages to see all valid stages'
            })
            self.log_visit(stage_id, 'invalid')
            return

        # Valid stage - return stage info
        stage_info = STAGE_INFO[stage_id]
        stage_index = VALID_STAGES.index(stage_id)

        response = {
            'stage_id': stage_id,
            'index': stage_index,
            'total_stages': len(VALID_STAGES),
            'title': stage_info['title'],
            'led_status': stage_info['led'],
            'next_stage': VALID_STAGES[stage_index + 1] if stage_index < len(VALID_STAGES) - 1 else None,
            'prev_stage': VALID_STAGES[stage_index - 1] if stage_index > 0 else None,
            'requires_ack': stage_id == 'f7',
            'timestamp': datetime.now().isoformat()
        }

        self.send_json(response)
        self.log_visit(stage_id, 'ok')

    def send_json(self, data: dict, status: int = 200):
        """Send JSON response"""
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2).encode('utf-8'))

    def send_error_json(self, status: int, message: str, extra: dict = None):
        """Send JSON error response"""
        data = {'error': message, 'status': status}
        if extra:
            data.update(extra)
        self.send_json(data, status)

    def log_visit(self, stage_id: str, status: str):
        """Log visit to CSV file"""
        try:
            file_exists = VISITS_FILE.exists()
            with open(VISITS_FILE, 'a', newline='') as f:
                writer = csv.writer(f)
                if not file_exists:
                    writer.writerow(['timestamp', 'stage_id', 'status', 'client_ip'])
                writer.writerow([
                    datetime.now().isoformat(),
                    stage_id,
                    status,
                    self.client_address[0]
                ])
        except Exception as e:
            print(f'[WARN] Failed to log visit: {e}')

    def log_message(self, format: str, *args):
        """Custom log format"""
        print(f'[{datetime.now().strftime("%H:%M:%S")}] {args[0]}')


def run_server(host: str = DEFAULT_HOST, port: int = DEFAULT_PORT):
    """Run the HTTP server"""
    # Ensure web directory exists
    if not WEB_DIR.exists():
        print(f'[ERROR] Web directory not found: {WEB_DIR}')
        sys.exit(1)

    server_address = (host, port)
    httpd = HTTPServer(server_address, TwinHTTPHandler)

    print(f'''
============================================================
       Package Journey Digital Twin - Phase 1
============================================================
  Server running at: http://{host}:{port}
  Web directory:     {str(WEB_DIR)}
  Valid stages:      M5-F8 (11 stages)
  Excluded stages:   R1-R4, M1-M4 (redirect to M5)
------------------------------------------------------------
  Endpoints:
    GET /              - Frontend UI
    GET /step/<id>     - Stage info (m5-f8)
    GET /stages        - List all stages
    GET /health        - Health check
------------------------------------------------------------
  Press Ctrl+C to stop
============================================================
''')

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\n[INFO] Server stopped')
        httpd.shutdown()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Package Journey Digital Twin Server')
    parser.add_argument('--host', default=DEFAULT_HOST, help=f'Host address (default: {DEFAULT_HOST})')
    parser.add_argument('--port', '-p', type=int, default=DEFAULT_PORT, help=f'Port number (default: {DEFAULT_PORT})')

    args = parser.parse_args()
    run_server(args.host, args.port)
