#!/usr/bin/env python3
"""
QR Code Generator for Package Journey Digital Twin
Generates SVG QR codes for stages M5-F8 (11 stages)
Excludes: R1-R4, M1-M4

Default base URL: http://10.42.0.1:8000
Configurable via --base-url or TWIN_BASE_URL environment variable
"""

import os
import sys
import argparse
from pathlib import Path

# Try to import qrcode library, provide fallback
try:
    import qrcode
    import qrcode.image.svg
    HAS_QRCODE = True
except ImportError:
    HAS_QRCODE = False

# Configuration
DEFAULT_BASE_URL = 'http://10.42.0.1:8000'
OUTPUT_DIR = Path(__file__).parent / 'qr'

# Valid stages (M5-F8 only)
VALID_STAGES = ['m5', 'm6', 'm7', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8']

# Stage titles for print sheet
STAGE_TITLES = {
    'm5': 'Plane Arrival & ULD Dock',
    'm6': 'Unload, Scan, RFID & Screening',
    'm7': 'ATLAS Ground Move',
    'f1': 'Destination Sort',
    'f2': 'Territory A/B/C',
    'f3': 'Route Optimization',
    'f4': 'Time Window / Known Closed',
    'f5': 'Package-Car Load',
    'f6': 'Dispatch',
    'f7': 'Delivery Instruction',
    'f8': 'Delivery Completion',
}


def generate_qr_svg(data: str, filename: Path) -> bool:
    """Generate QR code as SVG file"""
    if not HAS_QRCODE:
        return generate_qr_svg_fallback(data, filename)

    try:
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=10,
            border=2,
        )
        qr.add_data(data)
        qr.make(fit=True)

        # Create SVG image
        factory = qrcode.image.svg.SvgPathImage
        img = qr.make_image(image_factory=factory)

        # Save to file
        with open(filename, 'wb') as f:
            img.save(f)

        return True
    except Exception as e:
        print(f'[ERROR] Failed to generate QR for {filename}: {e}')
        return False


def generate_qr_svg_fallback(data: str, filename: Path) -> bool:
    """Generate placeholder SVG when qrcode library is not available"""
    # Simple placeholder SVG with text
    svg_content = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" fill="white" stroke="#ccc" stroke-width="2"/>
  <rect x="20" y="20" width="160" height="160" fill="#f0f0f0" rx="8"/>
  <text x="100" y="90" text-anchor="middle" font-family="monospace" font-size="14" fill="#666">QR Code</text>
  <text x="100" y="115" text-anchor="middle" font-family="monospace" font-size="10" fill="#999">{data[-20:]}</text>
  <text x="100" y="140" text-anchor="middle" font-family="monospace" font-size="8" fill="#bbb">(Install qrcode library)</text>
</svg>'''

    try:
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(svg_content)
        return True
    except Exception as e:
        print(f'[ERROR] Failed to write placeholder SVG: {e}')
        return False


def generate_print_html(base_url: str, output_dir: Path) -> bool:
    """Generate print.html with all QR codes"""
    html_content = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Package Journey Twin - QR Codes Print Sheet</title>
  <style>
    * {{
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }}

    body {{
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 20px;
      background: #f5f5f5;
    }}

    .header {{
      text-align: center;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 2px solid #333;
    }}

    .header h1 {{
      font-size: 24px;
      margin-bottom: 8px;
    }}

    .header p {{
      color: #666;
      font-size: 14px;
    }}

    .grid {{
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }}

    .qr-card {{
      background: white;
      border: 2px solid #333;
      border-radius: 8px;
      padding: 15px;
      text-align: center;
      page-break-inside: avoid;
    }}

    .qr-card img {{
      width: 150px;
      height: 150px;
      margin-bottom: 10px;
    }}

    .stage-id {{
      font-size: 20px;
      font-weight: 700;
      color: #6c5ce7;
      margin-bottom: 4px;
    }}

    .stage-title {{
      font-size: 12px;
      color: #333;
      margin-bottom: 8px;
    }}

    .stage-url {{
      font-size: 9px;
      color: #999;
      word-break: break-all;
    }}

    .footer {{
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      color: #666;
      font-size: 12px;
    }}

    @media print {{
      body {{
        background: white;
        padding: 10px;
      }}

      .qr-card {{
        border: 1px solid #000;
      }}

      .header, .footer {{
        border-color: #000;
      }}
    }}
  </style>
</head>
<body>
  <div class="header">
    <h1>Package Journey Digital Twin</h1>
    <p>QR Code Print Sheet | Stages M5-F8 | Base URL: {base_url}</p>
  </div>

  <div class="grid">
'''

    # Add QR cards for each stage
    for stage_id in VALID_STAGES:
        stage_url = f'{base_url}/step/{stage_id}'
        title = STAGE_TITLES.get(stage_id, stage_id.upper())

        html_content += f'''    <div class="qr-card">
      <img src="{stage_id}.svg" alt="QR Code for {stage_id.upper()}">
      <div class="stage-id">{stage_id.upper()}</div>
      <div class="stage-title">{title}</div>
      <div class="stage-url">{stage_url}</div>
    </div>
'''

    html_content += '''  </div>

  <div class="footer">
    <p>Generated for Package Journey Digital Twin | Phase 1</p>
    <p>Scan QR codes to jump to specific stages in the simulation</p>
  </div>
</body>
</html>
'''

    try:
        output_file = output_dir / 'print.html'
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write(html_content)
        return True
    except Exception as e:
        print(f'[ERROR] Failed to generate print.html: {e}')
        return False


def cleanup_obsolete_qrs(output_dir: Path):
    """Remove obsolete QR codes for excluded stages"""
    obsolete = ['r1', 'r2', 'r3', 'r4', 'm1', 'm2', 'm3', 'm4']
    removed = []

    for stage_id in obsolete:
        qr_file = output_dir / f'{stage_id}.svg'
        if qr_file.exists():
            try:
                qr_file.unlink()
                removed.append(stage_id)
            except Exception as e:
                print(f'[WARN] Could not remove {qr_file}: {e}')

    if removed:
        print(f'[INFO] Removed obsolete QR codes: {", ".join(removed)}')


def main():
    parser = argparse.ArgumentParser(
        description='Generate QR codes for Package Journey Digital Twin'
    )
    parser.add_argument(
        '--base-url', '-b',
        default=os.environ.get('TWIN_BASE_URL', DEFAULT_BASE_URL),
        help=f'Base URL for QR codes (default: {DEFAULT_BASE_URL}, or TWIN_BASE_URL env var)'
    )
    parser.add_argument(
        '--output', '-o',
        type=Path,
        default=OUTPUT_DIR,
        help=f'Output directory (default: {OUTPUT_DIR})'
    )
    parser.add_argument(
        '--clean',
        action='store_true',
        help='Remove obsolete M1-M4 QR codes if present'
    )

    args = parser.parse_args()

    # Create output directory
    args.output.mkdir(parents=True, exist_ok=True)

    print(f'''
============================================================
       QR Code Generator - Package Journey Twin
============================================================
  Base URL:    {args.base_url}
  Output dir:  {str(args.output)}
  Stages:      M5-F8 ({len(VALID_STAGES)} codes)
============================================================
''')

    if not HAS_QRCODE:
        print('[WARN] qrcode library not installed. Generating placeholder SVGs.')
        print('[HINT] Install with: pip install qrcode[pil]')
        print()

    # Cleanup obsolete QRs if requested
    if args.clean:
        cleanup_obsolete_qrs(args.output)

    # Generate QR codes
    success_count = 0
    for stage_id in VALID_STAGES:
        stage_url = f'{args.base_url}/step/{stage_id}'
        output_file = args.output / f'{stage_id}.svg'

        if generate_qr_svg(stage_url, output_file):
            print(f'  [OK] {stage_id}.svg -> {stage_url}')
            success_count += 1
        else:
            print(f'  [FAIL] {stage_id}.svg')

    # Generate print.html
    if generate_print_html(args.base_url, args.output):
        print(f'  [OK] print.html')
        success_count += 1

    print()
    print(f'Generated {success_count}/{len(VALID_STAGES) + 1} files')

    if success_count == len(VALID_STAGES) + 1:
        print('[SUCCESS] All QR codes generated successfully')
        return 0
    else:
        print('[WARN] Some files failed to generate')
        return 1


if __name__ == '__main__':
    sys.exit(main())
