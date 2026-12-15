
-- =====================================================
-- KAPITBAHAYHOA
-- Homeowners Association Dues Management System
-- Developer: Kylle Froi Visitacion (BSIT-3C)
-- =====================================================

-- =====================================================
-- 1. USERS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('treasurer', 'homeowner') NOT NULL DEFAULT 'homeowner',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================
-- 2. LOTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS lots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    block_no VARCHAR(20) NOT NULL,
    lot_no VARCHAR(20) NOT NULL,
    owner VARCHAR(100) NOT NULL,
    user_id INT NULL,
    status ENUM('occupied', 'vacant') NOT NULL DEFAULT 'occupied',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unique_block_lot (block_no, lot_no),

    CONSTRAINT fk_lots_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 3. DUES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS dues (
    id INT AUTO_INCREMENT PRIMARY KEY,
    `month` CHAR(7) NOT NULL,
    monthly_amount DECIMAL(10,2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unique_due_month (`month`),

    CONSTRAINT chk_monthly_amount
        CHECK (monthly_amount > 0)
) ENGINE=InnoDB;

-- =====================================================
-- 4. PAYMENTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lot_id INT NOT NULL,
    due_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    method ENUM('cash', 'gcash', 'bank_transfer', 'other')
        NOT NULL DEFAULT 'cash',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unique_lot_due (lot_id, due_id),

    CONSTRAINT fk_payments_lot
        FOREIGN KEY (lot_id)
        REFERENCES lots(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_payments_due
        FOREIGN KEY (due_id)
        REFERENCES dues(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_payment_amount
        CHECK (amount > 0)
) ENGINE=InnoDB;

-- =====================================================
-- 5. SAMPLE USERS
-- Demo password for all accounts: password
-- The value below is a PHP-compatible bcrypt hash.
-- Change demo passwords before using a public website.
-- =====================================================

INSERT INTO users (id, name, email, password, role)
VALUES
(
    1,
    'HOA Treasurer',
    'treasurer@hoa.test',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'treasurer'
),
(
    2,
    'Juan Dela Cruz',
    'juan@hoa.test',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'homeowner'
),
(
    3,
    'Maria Santos',
    'maria@hoa.test',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'homeowner'
)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    password = VALUES(password),
    role = VALUES(role);

-- =====================================================
-- 6. SAMPLE LOTS
-- =====================================================

INSERT INTO lots (id, block_no, lot_no, owner, user_id, status)
VALUES
(1, '1', '1', 'Juan Dela Cruz', 2, 'occupied'),
(2, '1', '2', 'Maria Santos', 3, 'occupied'),
(3, '1', '3', 'Pedro Reyes', NULL, 'vacant')
ON DUPLICATE KEY UPDATE
    owner = VALUES(owner),
    user_id = VALUES(user_id),
    status = VALUES(status);

-- =====================================================
-- 7. SAMPLE MONTHLY DUES
-- Five months at PHP 500 each
-- =====================================================

INSERT INTO dues (id, `month`, monthly_amount, description)
VALUES
(1, '2026-07', 500.00, 'July 2026 HOA Monthly Dues'),
(2, '2026-08', 500.00, 'August 2026 HOA Monthly Dues'),
(3, '2026-09', 500.00, 'September 2026 HOA Monthly Dues'),
(4, '2026-10', 500.00, 'October 2026 HOA Monthly Dues'),
(5, '2026-11', 500.00, 'November 2026 HOA Monthly Dues')
ON DUPLICATE KEY UPDATE
    monthly_amount = VALUES(monthly_amount),
    description = VALUES(description);

-- =====================================================
-- 8. SAMPLE PAYMENTS
-- Juan paid July and August.
-- Maria has not paid any of the five sample months.
-- =====================================================

INSERT INTO payments
    (id, lot_id, due_id, amount, payment_date, method)
VALUES
(1, 1, 1, 500.00, '2026-07-05', 'cash'),
(2, 1, 2, 500.00, '2026-08-05', 'gcash')
ON DUPLICATE KEY UPDATE
    amount = VALUES(amount),
    payment_date = VALUES(payment_date),
    method = VALUES(method);

-- =====================================================
-- END OF DATABASE
-- =====================================================

-- Expected sample results:
--
-- Juan Dela Cruz:
-- Total dues:       PHP 2,500
-- Total paid:       PHP 1,000
-- Remaining balance: PHP 1,500
-- Unpaid months:    3
-- Status:           Delinquent
--
-- Maria Santos:
-- Total dues:       PHP 2,500
-- Total paid:       PHP 0
-- Remaining balance: PHP 2,500
-- Unpaid months:    5
-- Status:           Delinquent
--
-- Pedro Reyes:
-- Vacant lot; excluded from occupied-lot balances.
