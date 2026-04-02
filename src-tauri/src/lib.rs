use rusqlite::{Connection, Result as SqliteResult};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

struct AppState {
    db: Mutex<Connection>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Category {
    pub id: Option<i64>,
    pub name: String,
    pub icon: String,
    pub color: String,
    pub created_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Subscription {
    pub id: Option<i64>,
    pub name: String,
    pub category_id: i64,
    pub amount: f64,
    pub cycle: String,
    pub start_date: String,
    pub remark: String,
    pub created_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Bill {
    pub id: Option<i64>,
    pub subscription_id: Option<i64>,
    pub amount: f64,
    pub date: String,
    pub remark: String,
}

fn init_db(conn: &Connection) -> SqliteResult<()> {
    conn.execute(
        "CREATE TABLE IF NOT EXISTS category (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            icon TEXT NOT NULL,
            color TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    )?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS subscription (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category_id INTEGER NOT NULL,
            amount REAL NOT NULL,
            cycle TEXT NOT NULL,
            start_date TEXT NOT NULL,
            remark TEXT DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES category(id)
        )",
        [],
    )?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS bill (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subscription_id INTEGER,
            amount REAL NOT NULL,
            date TEXT NOT NULL,
            remark TEXT DEFAULT '',
            FOREIGN KEY (subscription_id) REFERENCES subscription(id)
        )",
        [],
    )?;

    // 插入默认分类
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM category", [], |row| row.get(0))?;
    if count == 0 {
        conn.execute(
            "INSERT INTO category (name, icon, color) VALUES ('视频会员', 'VideoCameraOutlined', '#1890ff')",
            [],
        )?;
        conn.execute(
            "INSERT INTO category (name, icon, color) VALUES ('音乐会员', 'CustomerServiceOutlined', '#52c41a')",
            [],
        )?;
        conn.execute(
            "INSERT INTO category (name, icon, color) VALUES ('云计算', 'CloudOutlined', '#722ed1')",
            [],
        )?;
        conn.execute(
            "INSERT INTO category (name, icon, color) VALUES ('手机话费', 'PhoneOutlined', '#fa8c16')",
            [],
        )?;
    }

    Ok(())
}

// Category commands
#[tauri::command]
fn get_categories(state: State<AppState>) -> Result<Vec<Category>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, name, icon, color, created_at FROM category ORDER BY id")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Category {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                icon: row.get(2)?,
                color: row.get(3)?,
                created_at: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let categories: Vec<Category> = rows.filter_map(|r| r.ok()).collect();
    Ok(categories)
}

#[tauri::command]
fn add_category(state: State<AppState>, category: Category) -> Result<i64, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO category (name, icon, color) VALUES (?1, ?2, ?3)",
        [&category.name, &category.icon, &category.color],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn update_category(state: State<AppState>, category: Category) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE category SET name = ?1, icon = ?2, color = ?3 WHERE id = ?4",
        rusqlite::params![category.name, category.icon, category.color, category.id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_category(state: State<AppState>, id: i64) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM category WHERE id = ?1", [id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

// Subscription commands
#[tauri::command]
fn get_subscriptions(state: State<AppState>) -> Result<Vec<Subscription>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT id, name, category_id, amount, cycle, start_date, remark, created_at
             FROM subscription ORDER BY id",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Subscription {
                id: Some(row.get(0)?),
                name: row.get(1)?,
                category_id: row.get(2)?,
                amount: row.get(3)?,
                cycle: row.get(4)?,
                start_date: row.get(5)?,
                remark: row.get(6)?,
                created_at: row.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let subscriptions: Vec<Subscription> = rows.filter_map(|r| r.ok()).collect();
    Ok(subscriptions)
}

#[tauri::command]
fn add_subscription(state: State<AppState>, subscription: Subscription) -> Result<i64, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO subscription (name, category_id, amount, cycle, start_date, remark) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![subscription.name, subscription.category_id, subscription.amount, subscription.cycle, subscription.start_date, subscription.remark],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn update_subscription(state: State<AppState>, subscription: Subscription) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE subscription SET name = ?1, category_id = ?2, amount = ?3, cycle = ?4, start_date = ?5, remark = ?6 WHERE id = ?7",
        rusqlite::params![subscription.name, subscription.category_id, subscription.amount, subscription.cycle, subscription.start_date, subscription.remark, subscription.id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_subscription(state: State<AppState>, id: i64) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM subscription WHERE id = ?1", [id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

// Bill commands
#[tauri::command]
fn get_bills(state: State<AppState>) -> Result<Vec<Bill>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, subscription_id, amount, date, remark FROM bill ORDER BY date DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Bill {
                id: Some(row.get(0)?),
                subscription_id: row.get(1)?,
                amount: row.get(2)?,
                date: row.get(3)?,
                remark: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let bills: Vec<Bill> = rows.filter_map(|r| r.ok()).collect();
    Ok(bills)
}

#[tauri::command]
fn add_bill(state: State<AppState>, bill: Bill) -> Result<i64, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO bill (subscription_id, amount, date, remark) VALUES (?1, ?2, ?3, ?4)",
        rusqlite::params![bill.subscription_id, bill.amount, bill.date, bill.remark],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn delete_bill(state: State<AppState>, id: i64) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM bill WHERE id = ?1", [id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

// Dashboard stats
#[derive(Debug, Serialize)]
pub struct DashboardStats {
    pub total_this_month: f64,
    pub category_breakdown: Vec<CategoryBreakdown>,
    pub monthly_trend: Vec<MonthlyTrend>,
}

#[derive(Debug, Serialize)]
pub struct CategoryBreakdown {
    pub category_name: String,
    pub color: String,
    pub amount: f64,
}

#[derive(Debug, Serialize)]
pub struct MonthlyTrend {
    pub month: String,
    pub amount: f64,
}

#[tauri::command]
fn get_dashboard_stats(state: State<AppState>) -> Result<DashboardStats, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 本月消费总计
    let total_this_month: f64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount), 0) FROM bill WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now')",
            [],
            |row| row.get(0),
        )
        .unwrap_or(0.0);

    // 分类占比
    let mut stmt = conn
        .prepare(
            "SELECT c.name, c.color, COALESCE(SUM(b.amount), 0) as total
             FROM category c
             LEFT JOIN subscription s ON c.id = s.category_id
             LEFT JOIN bill b ON s.id = b.subscription_id
             WHERE strftime('%Y-%m', b.date) = strftime('%Y-%m', 'now')
             GROUP BY c.id
             HAVING total > 0",
        )
        .map_err(|e| e.to_string())?;
    let category_breakdown: Vec<CategoryBreakdown> = stmt
        .query_map([], |row| {
            Ok(CategoryBreakdown {
                category_name: row.get(0)?,
                color: row.get(1)?,
                amount: row.get(2)?,
            })
        })
        .ok()
        .map(|iter| iter.filter_map(|r| r.ok()).collect())
        .unwrap_or_default();

    // 近6个月趋势
    let mut monthly_trend = Vec::new();
    for i in (0..6).rev() {
        let _month_query = if i == 0 {
            "strftime('%Y-%m', 'now')".to_string()
        } else {
            format!("strftime('%Y-%m', 'now', '-{} months')", i)
        };
        let month_label: String = conn
            .query_row(
                &format!(
                    "SELECT strftime('%Y-%m', 'now', '-{} months')",
                    i
                ),
                [],
                |row| row.get(0),
            )
            .unwrap_or_default();
        let amount: f64 = conn
            .query_row(
                &format!(
                    "SELECT COALESCE(SUM(amount), 0) FROM bill WHERE strftime('%Y-%m', date) = '{}'",
                    month_label
                ),
                [],
                |row| row.get(0),
            )
            .unwrap_or(0.0);
        monthly_trend.push(MonthlyTrend {
            month: month_label,
            amount,
        });
    }

    Ok(DashboardStats {
        total_this_month,
        category_breakdown,
        monthly_trend,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_dir = dirs::data_local_dir()
        .unwrap_or_else(|| std::path::PathBuf::from("."))
        .join("personal-butler");
    std::fs::create_dir_all(&app_dir).ok();
    let db_path = app_dir.join("data.db");

    let conn = Connection::open(&db_path).expect("Failed to open database");
    init_db(&conn).expect("Failed to initialize database");

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            db: Mutex::new(conn),
        })
        .invoke_handler(tauri::generate_handler![
            get_categories,
            add_category,
            update_category,
            delete_category,
            get_subscriptions,
            add_subscription,
            update_subscription,
            delete_subscription,
            get_bills,
            add_bill,
            delete_bill,
            get_dashboard_stats,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
