-- Order Processing System - Database Triggers (MySQL 8.0+)
USE bookstore_ops;

DROP TRIGGER IF EXISTS trg_books_before_update_non_negative;
DROP TRIGGER IF EXISTS trg_books_after_update_auto_reorder;
DROP TRIGGER IF EXISTS trg_publisher_orders_after_update_confirm;

DELIMITER $$

-- Trigger 1: Prevent negative stock quantity on Books (Part 1, II.2.c)
CREATE TRIGGER trg_books_before_update_non_negative
BEFORE UPDATE ON Books
FOR EACH ROW
BEGIN
    IF NEW.stock_quantity < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Integrity Error: Book stock quantity cannot be negative.';
    END IF;
END$$

-- Trigger 2: Automatically place a constant-quantity replenishment order
-- when stock drops from >= threshold to < threshold (Part 1, II.3.a-b)
CREATE TRIGGER trg_books_after_update_auto_reorder
AFTER UPDATE ON Books
FOR EACH ROW
BEGIN
    DECLARE constant_order_qty INT DEFAULT 20;

    IF OLD.stock_quantity >= OLD.threshold AND NEW.stock_quantity < NEW.threshold THEN
        INSERT INTO Publisher_Orders (isbn, quantity, order_date, status)
        VALUES (NEW.isbn, constant_order_qty, NOW(), 'Pending');
    END IF;
END$$

-- Trigger 3: Automatically add ordered quantity to book stock
-- when an Admin confirms a Pending publisher order (Part 1, II.4.a-b)
CREATE TRIGGER trg_publisher_orders_after_update_confirm
AFTER UPDATE ON Publisher_Orders
FOR EACH ROW
BEGIN
    IF OLD.status = 'Pending' AND NEW.status = 'Confirmed' THEN
        UPDATE Books
        SET stock_quantity = stock_quantity + NEW.quantity
        WHERE isbn = NEW.isbn;
    END IF;
END$$

DELIMITER ;