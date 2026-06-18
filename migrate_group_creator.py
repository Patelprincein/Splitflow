
import sqlite3
import sys
import os

# Add parent directory to path to import backend modules if needed, 
# but for raw SQL migration we might not need it. 
# However, to be safe and consistent:
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

DB_FILE = "./splitflow.db"

def migrate():
    print(f"Migrating database: {DB_FILE}")
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    try:
        # 1. Check if column exists
        cursor.execute("PRAGMA table_info(groups)")
        columns = [info[1] for info in cursor.fetchall()]
        
        if "creator_id" in columns:
            print("Column 'creator_id' already exists in 'groups' table.")
        else:
            print("Adding 'creator_id' column to 'groups' table...")
            cursor.execute("ALTER TABLE groups ADD COLUMN creator_id INTEGER REFERENCES users(id)")
            print("Column added.")

        # 2. Backfill creator_id
        # Strategy: For existing groups, set creator_id to the first member found in group_members
        print("Backfilling creator_id for existing groups...")
        
        cursor.execute("SELECT id FROM groups")
        groups = cursor.fetchall()
        
        for group in groups:
            group_id = group[0]
            # Find the member with the lowest ID (likely the first one who joined/created)
            cursor.execute("""
                SELECT user_id FROM group_members 
                WHERE group_id = ? 
                ORDER BY rowid ASC 
                LIMIT 1
            """, (group_id,))
            
            member = cursor.fetchone()
            if member:
                creator_id = member[0]
                cursor.execute("UPDATE groups SET creator_id = ? WHERE id = ?", (creator_id, group_id))
                print(f"  Group {group_id}: Set creator_id to {creator_id}")
            else:
                print(f"  Group {group_id}: No members found, skipping backfill.")

        conn.commit()
        print("Migration successful.")

    except Exception as e:
        print(f"Migration failed: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
