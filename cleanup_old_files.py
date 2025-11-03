#!/usr/bin/env python3
"""
Chat Files Cleanup Utility

This script helps manage chat file storage by:
- Listing all chat files with size and age
- Deleting files older than specified days
- Showing storage statistics
- Optional: Archive files before deletion

Usage:
    python cleanup_old_files.py --list                  # List all files
    python cleanup_old_files.py --stats                 # Show statistics
    python cleanup_old_files.py --delete-older 30       # Delete files older than 30 days
    python cleanup_old_files.py --delete-older 30 --dry-run  # Preview what will be deleted
"""

import os
import sys
from pathlib import Path
from datetime import datetime, timedelta
import shutil
import argparse

# Get the upload directory
SCRIPT_DIR = Path(__file__).parent
UPLOAD_DIR = SCRIPT_DIR / "uploads" / "chat_files"

def format_size(bytes):
    """Convert bytes to human readable format"""
    for unit in ['B', 'KB', 'MB', 'GB']:
        if bytes < 1024.0:
            return f"{bytes:.2f} {unit}"
        bytes /= 1024.0
    return f"{bytes:.2f} TB"

def get_file_age_days(file_path):
    """Get file age in days"""
    modified_time = datetime.fromtimestamp(file_path.stat().st_mtime)
    age = datetime.now() - modified_time
    return age.days

def list_files():
    """List all files with details"""
    if not UPLOAD_DIR.exists():
        print(f"❌ Upload directory not found: {UPLOAD_DIR}")
        return
    
    files = list(UPLOAD_DIR.glob("*"))
    files.sort(key=lambda f: f.stat().st_mtime, reverse=True)
    
    print(f"\n📂 Chat Files in: {UPLOAD_DIR}")
    print(f"{'='*80}")
    print(f"{'Filename':<50} {'Size':<12} {'Age (days)':<12}")
    print(f"{'-'*80}")
    
    for file in files:
        if file.is_file():
            size = format_size(file.stat().st_size)
            age = get_file_age_days(file)
            print(f"{file.name:<50} {size:<12} {age:<12}")
    
    print(f"{'-'*80}")
    print(f"Total files: {len(files)}\n")

def show_statistics():
    """Show storage statistics"""
    if not UPLOAD_DIR.exists():
        print(f"❌ Upload directory not found: {UPLOAD_DIR}")
        return
    
    files = list(UPLOAD_DIR.glob("*"))
    
    if not files:
        print("📊 No files found")
        return
    
    total_size = sum(f.stat().st_size for f in files if f.is_file())
    file_count = len([f for f in files if f.is_file()])
    
    # Group by age
    age_groups = {
        'Today': 0,
        '1-7 days': 0,
        '8-30 days': 0,
        '31-90 days': 0,
        '90+ days': 0
    }
    
    for file in files:
        if file.is_file():
            age = get_file_age_days(file)
            if age == 0:
                age_groups['Today'] += 1
            elif age <= 7:
                age_groups['1-7 days'] += 1
            elif age <= 30:
                age_groups['8-30 days'] += 1
            elif age <= 90:
                age_groups['31-90 days'] += 1
            else:
                age_groups['90+ days'] += 1
    
    print("\n📊 Storage Statistics")
    print(f"{'='*60}")
    print(f"📁 Location: {UPLOAD_DIR}")
    print(f"📦 Total files: {file_count}")
    print(f"💾 Total size: {format_size(total_size)}")
    print(f"\n📅 Files by age:")
    for age_group, count in age_groups.items():
        if count > 0:
            print(f"   {age_group}: {count} files")
    print(f"{'='*60}\n")

def delete_old_files(days, dry_run=False):
    """Delete files older than specified days"""
    if not UPLOAD_DIR.exists():
        print(f"❌ Upload directory not found: {UPLOAD_DIR}")
        return
    
    cutoff_date = datetime.now() - timedelta(days=days)
    files_to_delete = []
    total_size = 0
    
    for file in UPLOAD_DIR.glob("*"):
        if file.is_file():
            modified_time = datetime.fromtimestamp(file.stat().st_mtime)
            if modified_time < cutoff_date:
                files_to_delete.append(file)
                total_size += file.stat().st_size
    
    if not files_to_delete:
        print(f"✅ No files older than {days} days found")
        return
    
    print(f"\n🗑️  Files to delete (older than {days} days):")
    print(f"{'='*80}")
    
    for file in files_to_delete[:10]:  # Show first 10
        age = get_file_age_days(file)
        size = format_size(file.stat().st_size)
        print(f"   {file.name[:60]:<60} {size:<10} ({age} days old)")
    
    if len(files_to_delete) > 10:
        print(f"   ... and {len(files_to_delete) - 10} more files")
    
    print(f"{'-'*80}")
    print(f"📦 Total: {len(files_to_delete)} files")
    print(f"💾 Total size: {format_size(total_size)}")
    print(f"{'='*80}\n")
    
    if dry_run:
        print("🔍 DRY RUN - No files were deleted")
        print("💡 Remove --dry-run flag to actually delete these files")
        return
    
    # Confirm deletion
    response = input(f"⚠️  Are you sure you want to delete {len(files_to_delete)} files? (yes/no): ")
    if response.lower() != 'yes':
        print("❌ Cancelled - No files deleted")
        return
    
    # Delete files
    deleted = 0
    for file in files_to_delete:
        try:
            file.unlink()
            deleted += 1
        except Exception as e:
            print(f"❌ Error deleting {file.name}: {e}")
    
    print(f"\n✅ Deleted {deleted} files ({format_size(total_size)} freed)")
    print(f"💡 Run with --stats to see updated statistics\n")

def create_backup():
    """Create a backup of chat_files directory"""
    if not UPLOAD_DIR.exists():
        print(f"❌ Upload directory not found: {UPLOAD_DIR}")
        return
    
    backup_name = f"chat_files_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    backup_path = UPLOAD_DIR.parent / backup_name
    
    print(f"📦 Creating backup...")
    shutil.copytree(UPLOAD_DIR, backup_path)
    
    # Calculate size
    total_size = sum(f.stat().st_size for f in backup_path.glob("*") if f.is_file())
    file_count = len(list(backup_path.glob("*")))
    
    print(f"✅ Backup created: {backup_path}")
    print(f"   Files: {file_count}")
    print(f"   Size: {format_size(total_size)}\n")

def main():
    parser = argparse.ArgumentParser(
        description='Chat Files Cleanup Utility',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python cleanup_old_files.py --list
  python cleanup_old_files.py --stats
  python cleanup_old_files.py --delete-older 30 --dry-run
  python cleanup_old_files.py --delete-older 30
  python cleanup_old_files.py --backup
        """
    )
    
    parser.add_argument('--list', action='store_true', 
                        help='List all files with details')
    parser.add_argument('--stats', action='store_true', 
                        help='Show storage statistics')
    parser.add_argument('--delete-older', type=int, metavar='DAYS',
                        help='Delete files older than specified days')
    parser.add_argument('--dry-run', action='store_true',
                        help='Preview deletion without actually deleting')
    parser.add_argument('--backup', action='store_true',
                        help='Create a backup of all chat files')
    
    args = parser.parse_args()
    
    if not any(vars(args).values()):
        parser.print_help()
        return
    
    if args.backup:
        create_backup()
    
    if args.list:
        list_files()
    
    if args.stats:
        show_statistics()
    
    if args.delete_older is not None:
        delete_old_files(args.delete_older, args.dry_run)

if __name__ == "__main__":
    main()

