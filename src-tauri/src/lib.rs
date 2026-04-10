use rusqlite::{Connection, Result as SqliteResult};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_notification::NotificationExt;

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
    pub start_date: Option<String>,
    pub remark: Option<String>,
    pub notify_before_days: Option<i32>,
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
            start_date TEXT,
            remark TEXT DEFAULT '',
            notify_before_days INTEGER DEFAULT 0,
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
            "SELECT id, name, category_id, amount, cycle, start_date, remark, notify_before_days, created_at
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
                notify_before_days: row.get(7)?,
                created_at: row.get(8)?,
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
        "INSERT INTO subscription (name, category_id, amount, cycle, start_date, remark, notify_before_days) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        rusqlite::params![subscription.name, subscription.category_id, subscription.amount, subscription.cycle, subscription.start_date, subscription.remark, subscription.notify_before_days],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn update_subscription(state: State<AppState>, subscription: Subscription) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE subscription SET name = ?1, category_id = ?2, amount = ?3, cycle = ?4, start_date = ?5, remark = ?6, notify_before_days = ?7 WHERE id = ?8",
        rusqlite::params![subscription.name, subscription.category_id, subscription.amount, subscription.cycle, subscription.start_date, subscription.remark, subscription.notify_before_days, subscription.id],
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
    pub yearly_avg: f64,
    pub yearly_total: f64,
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
fn get_dashboard_stats(state: State<AppState>, year: Option<i32>, period: Option<String>) -> Result<DashboardStats, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 获取所有订阅（包含 start_date）
    let mut stmt = conn
        .prepare("SELECT id, category_id, amount, cycle, start_date FROM subscription")
        .map_err(|e| e.to_string())?;
    let subscriptions: Vec<(i64, i64, f64, String, Option<String>)> = stmt
        .query_map([], |row| {
            Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?))
        })
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    // 获取所有分类
    let mut cat_stmt = conn
        .prepare("SELECT id, name, color FROM category")
        .map_err(|e| e.to_string())?;
    let categories: std::collections::HashMap<i64, (String, String)> = cat_stmt
        .query_map([], |row| Ok((row.get(0)?, (row.get(1)?, row.get(2)?))))
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    // 确定查询的年份和周期
    let query_year = year.unwrap_or_else(|| {
        conn.query_row("SELECT CAST(strftime('%Y', 'now') AS INTEGER)", [], |row| row.get(0))
            .unwrap_or(2026)
    });
    let query_period = period.unwrap_or_else(|| "month".to_string());

    // 目标月份标签
    let target_month_label = if query_period == "month" {
        conn.query_row("SELECT strftime('%Y-%m', 'now')", [], |row| row.get(0))
            .unwrap_or_else(|_| "2026-04".to_string())
    } else {
        conn.query_row(&format!("SELECT strftime('%Y-%m', '{}-01-01', '+{} months')", query_year, 3), [], |row| row.get(0))
            .unwrap_or_else(|_| format!("{}-01", query_year))
    };

    // 获取目标周期账单总额
    let bill_filter = if query_period == "month" {
        format!("strftime('%Y-%m', date) = '{}'", target_month_label)
    } else {
        format!("strftime('%Y', date) = '{}'", query_year)
    };
    let bills_total: f64 = conn
        .query_row(
            &format!("SELECT COALESCE(SUM(amount), 0) FROM bill WHERE {}", bill_filter),
            [],
            |row| row.get(0),
        )
        .unwrap_or(0.0);

    // 目标周期新增订阅
    let subs_total: f64 = subscriptions
        .iter()
        .filter(|(_, _, _, _, start_date)| {
            match start_date {
                None => false,
                Some(start) => if query_period == "month" {
                    start.starts_with(&target_month_label)
                } else {
                    start.starts_with(&format!("{}-", query_year))
                },
            }
        })
        .map(|(_, _, amount, _, _)| amount)
        .sum();

    let total_target = subs_total + bills_total;

    // 分类占比
    let mut category_breakdown_map: std::collections::HashMap<i64, f64> = std::collections::HashMap::new();

    // 订阅分摊到分类
    for (_, category_id, amount, _, _) in subscriptions.iter().filter(|(_, _, _, _, start_date)| {
        match start_date {
            None => false,
            Some(start) => if query_period == "month" {
                start.starts_with(&target_month_label)
            } else {
                start.starts_with(&format!("{}-", query_year))
            },
        }
    }) {
        *category_breakdown_map.entry(*category_id).or_insert(0.0) += *amount;
    }

    // 账单分摊到分类
    let bill_cat_filter = if query_period == "month" {
        format!("strftime('%Y-%m', b.date) = '{}'", target_month_label)
    } else {
        format!("strftime('%Y', b.date) = '{}'", query_year)
    };
    let mut bill_stmt = conn
        .prepare(
            &format!(
                "SELECT s.category_id, b.amount
                 FROM bill b
                 JOIN subscription s ON b.subscription_id = s.id
                 WHERE {}",
                bill_cat_filter
            ),
        )
        .map_err(|e| e.to_string())?;
    let bill_by_category: Vec<(i64, f64)> = bill_stmt
        .query_map([], |row| Ok((row.get(0)?, row.get(1)?)))
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();
    for (cat_id, amount) in bill_by_category {
        *category_breakdown_map.entry(cat_id).or_insert(0.0) += amount;
    }

    let category_breakdown: Vec<CategoryBreakdown> = category_breakdown_map
        .into_iter()
        .filter_map(|(cat_id, amount)| {
            categories.get(&cat_id).map(|(name, color)| CategoryBreakdown {
                category_name: name.clone(),
                color: color.clone(),
                amount,
            })
        })
        .collect();

    // 近6个月趋势
    let mut monthly_trend = Vec::new();
    for i in (0..6).rev() {
        let month_label: String = conn
            .query_row(
                &format!("SELECT strftime('%Y-%m', 'now', '-{} months')", i),
                [],
                |row| row.get(0),
            )
            .unwrap_or_default();

        let bill_amount: f64 = conn
            .query_row(
                &format!(
                    "SELECT COALESCE(SUM(amount), 0) FROM bill WHERE strftime('%Y-%m', date) = '{}'",
                    month_label
                ),
                [],
                |row| row.get(0),
            )
            .unwrap_or(0.0);

        let subs_in_month: f64 = subscriptions
            .iter()
            .filter(|(_, _, _, _, start_date)| {
                match start_date {
                    None => false,
                    Some(start) => start.starts_with(&month_label),
                }
            })
            .map(|(_, _, amount, _, _)| amount)
            .sum();

        monthly_trend.push(MonthlyTrend {
            month: month_label,
            amount: subs_in_month + bill_amount,
        });
    }

    // 年度统计
    let current_month: i32 = conn
        .query_row("SELECT CAST(strftime('%m', 'now') AS INTEGER)", [], |row| row.get(0))
        .unwrap_or(4);

    let yearly_subs_total: f64 = subscriptions
        .iter()
        .filter(|(_, _, _, _, start_date)| {
            match start_date {
                None => false,
                Some(start) => start.starts_with(&format!("{}-", query_year)),
            }
        })
        .map(|(_, _, amount, _, _)| amount)
        .sum();

    let yearly_bill_total: f64 = conn
        .query_row(
            &format!("SELECT COALESCE(SUM(amount), 0) FROM bill WHERE strftime('%Y', date) = '{}'", query_year),
            [],
            |row| row.get(0),
        )
        .unwrap_or(0.0);

    let yearly_total = yearly_subs_total + yearly_bill_total;
    let yearly_avg = if current_month > 0 {
        yearly_total / (current_month as f64)
    } else {
        yearly_total
    };

    Ok(DashboardStats {
        total_this_month: total_target,
        category_breakdown,
        monthly_trend,
        yearly_avg,
        yearly_total,
    })
}

// 计算下一次到期日期（从 start_date 开始，按 cycle 推算到未来）
fn calc_next_expiry(start_date: &str, cycle: &str) -> Option<chrono::NaiveDate> {
    let start = chrono::NaiveDate::parse_from_str(start_date, "%Y-%m-%d").ok()?;
    let today = chrono::Local::now().date_naive();
    let mut next = start;

    loop {
        match cycle {
            "monthly" => next = next + chrono::Duration::days(30),
            "quarterly" => next = next + chrono::Duration::days(90),
            "yearly" => next = next + chrono::Duration::days(365),
            _ => return None,
        }
        if next > today {
            return Some(next);
        }
    }
}

// 检查即将到期的订阅并发送通知
#[tauri::command]
fn check_expiring_subscriptions(app: AppHandle, state: State<AppState>) -> Result<(), String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    let tomorrow = (chrono::Local::now().date_naive() + chrono::Duration::days(1)).format("%Y-%m-%d").to_string();

    let mut stmt = conn
        .prepare("SELECT id, name, cycle, start_date FROM subscription WHERE notify_before_days = 1")
        .map_err(|e| e.to_string())?;

    let subs: Vec<(i64, String, String, Option<String>)> = stmt
        .query_map([], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)))
        .map_err(|e| e.to_string())?
        .filter_map(|r| r.ok())
        .collect();

    for (_, name, cycle, start_date) in subs {
        if let Some(start) = start_date {
            if let Some(next_expiry) = calc_next_expiry(&start, &cycle) {
                if next_expiry.format("%Y-%m-%d").to_string() == tomorrow {
                    let msg = format!("{} 明天到期，请及时续费！", name);
                    let _ = app.notification()
                        .builder()
                        .title("订阅到期提醒")
                        .body(&msg)
                        .show();
                }
            }
        }
    }

    Ok(())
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

    // 迁移：已有订阅的 notify_before_days 如果为 NULL，设为 0
    conn.execute("UPDATE subscription SET notify_before_days = 0 WHERE notify_before_days IS NULL", [])
        .ok();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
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
            check_expiring_subscriptions,
        ])
        .setup(|app| {
            // 启动时检查一次
            let handle = app.handle().clone();
            let state: tauri::State<AppState> = app.state();
            let _ = check_expiring_subscriptions(handle, state);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
