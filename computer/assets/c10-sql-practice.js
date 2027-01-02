/* Grade 10 DBMS — Shared Interactive DDL/DML SQL Practice Validator */
(function(){
  /* ========================================================
     INTERACTIVE SQL VALIDATOR (PRACTICE 1 TO PRACTICE 9)
     With Strict Case-Sensitivity for Database, Table & Column Names
     ======================================================== */
  function normalizeSql(sql){
    var s = (sql || "").trim();
    if (s.endsWith(";")) s = s.slice(0, -1).trim();
    return s.replace(/\s+/g, " ");
  }

  function unquoteIdent(str){
    return (str || "").replace(/`/g, "");
  }

  function normExpr(str){
    return (str || "").toLowerCase().replace(/\s+/g, "");
  }

  function validateSqlTask(taskId, sql){
    var s = normalizeSql(sql);
    var lower = s.toLowerCase();
    var compact = normExpr(s);
    if (!s) return { ok: false, msg: "Please enter a SQL statement." };

    /* ---- PRACTICE 1: DDL (SchoolPortal) ---- */
    if (taskId === "p1_a") {
      var m = s.match(/^create\s+(?:database|schema)(?:\s+if\s+not\s+exists)?\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Syntax error. Expected: CREATE DATABASE SchoolPortal;" };
      var db = unquoteIdent(m[1]);
      if (db !== "SchoolPortal") return { ok: false, msg: "Database name is case-sensitive: expected 'SchoolPortal', but got '" + db + "'." };
      return { ok: true };
    }
    if (taskId === "p1_b") {
      var m = s.match(/^use\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Syntax error. Expected: USE SchoolPortal;" };
      var db = unquoteIdent(m[1]);
      if (db !== "SchoolPortal") return { ok: false, msg: "Database name is case-sensitive: expected 'SchoolPortal', but got '" + db + "'." };
      return { ok: true };
    }
    if (taskId === "p1_c") {
      var tm = s.match(/^create\s+table(?:\s+if\s+not\s+exists)?\s+(?:(`?[\w$]+`?)\.)?(`?[\w$]+`?)\s*\((.+)\)$/i);
      if (!tm) return { ok: false, msg: "Check your CREATE TABLE syntax and parentheses." };
      if (tm[1] && unquoteIdent(tm[1]) !== "SchoolPortal") return { ok: false, msg: "Database prefix is case-sensitive: expected 'SchoolPortal'." };
      var tbl = unquoteIdent(tm[2]);
      if (tbl !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students', but got '" + tbl + "'." };
      
      // Column case checks
      if (lower.indexOf("student_id") !== -1 && s.indexOf("student_id") === -1)
        return { ok: false, msg: "Column name is case-sensitive: please use lowercase 'student_id'." };
      if (!/student_id\s+(int|integer)/i.test(lower) || lower.indexOf("primary") === -1 || lower.indexOf("key") === -1)
        return { ok: false, msg: "Column 'student_id' must be INT PRIMARY KEY." };

      if (lower.indexOf("full_name") !== -1 && s.indexOf("full_name") === -1)
        return { ok: false, msg: "Column name is case-sensitive: please use lowercase 'full_name'." };
      if (!/full_name\s+(varchar|char)\s*\(\s*80\s*\)/i.test(lower) || lower.indexOf("not null") === -1)
        return { ok: false, msg: "Column 'full_name' must be VARCHAR(80) NOT NULL." };

      if (lower.indexOf("grade_level") !== -1 && s.indexOf("grade_level") === -1)
        return { ok: false, msg: "Column name is case-sensitive: please use lowercase 'grade_level'." };
      if (!/grade_level\s+(int|integer)/i.test(lower))
        return { ok: false, msg: "Column 'grade_level' must be INT." };

      if (lower.indexOf("email") !== -1 && s.indexOf("email") === -1)
        return { ok: false, msg: "Column name is case-sensitive: please use lowercase 'email'." };
      if (!/email\s+(varchar|char)\s*\(\s*100\s*\)/i.test(lower) || lower.indexOf("unique") === -1)
        return { ok: false, msg: "Column 'email' must be VARCHAR(100) UNIQUE." };
      return { ok: true };
    }
    if (taskId === "p1_d") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+add(?:\s+column)?\s+(`?[\w$]+`?)\s+(\w+)$/i);
      if (!m) return { ok: false, msg: "Syntax error. Expected: ALTER TABLE Students ADD Date_of_birth DATE;" };
      var tbl = unquoteIdent(m[1]), col = unquoteIdent(m[2]);
      if (tbl !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      if (col !== "Date_of_birth") return { ok: false, msg: "Column name is case-sensitive: expected 'Date_of_birth', but got '" + col + "'." };
      if (m[3].toUpperCase() !== "DATE") return { ok: false, msg: "Column data type must be DATE." };
      return { ok: true };
    }
    if (taskId === "p1_e") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+drop(?:\s+column)?\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Syntax error. Expected: ALTER TABLE Students DROP COLUMN grade_level;" };
      var tbl = unquoteIdent(m[1]), col = unquoteIdent(m[2]);
      if (tbl !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      if (col !== "grade_level") return { ok: false, msg: "Column name is case-sensitive: expected 'grade_level'." };
      return { ok: true };
    }
    if (taskId === "p1_f") {
      var m = s.match(/^truncate(?:\s+table)?\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: TRUNCATE TABLE Students;" };
      var tbl = unquoteIdent(m[1]);
      if (tbl !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p1_g") {
      var m = s.match(/^drop\s+table(?:\s+if\s+exists)?\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: DROP TABLE Students;" };
      var tbl = unquoteIdent(m[1]);
      if (tbl !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p1_h") {
      var m = s.match(/^drop\s+(?:database|schema)(?:\s+if\s+exists)?\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: DROP DATABASE SchoolPortal;" };
      var db = unquoteIdent(m[1]);
      if (db !== "SchoolPortal") return { ok: false, msg: "Database name is case-sensitive: expected 'SchoolPortal'." };
      return { ok: true };
    }

    /* ---- PRACTICE 2: DDL ALTER, MODIFY & RENAME (LibraryDB) ---- */
    if (taskId === "p2_a") {
      var m = s.match(/^create\s+(?:database|schema)(?:\s+if\s+not\s+exists)?\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: CREATE DATABASE LibraryDB;" };
      var db = unquoteIdent(m[1]);
      if (db !== "LibraryDB") return { ok: false, msg: "Database name is case-sensitive: expected 'LibraryDB'." };
      return { ok: true };
    }
    if (taskId === "p2_b") {
      var m = s.match(/^use\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: USE LibraryDB;" };
      var db = unquoteIdent(m[1]);
      if (db !== "LibraryDB") return { ok: false, msg: "Database name is case-sensitive: expected 'LibraryDB'." };
      return { ok: true };
    }
    if (taskId === "p2_c") {
      var tm = s.match(/^create\s+table(?:\s+if\s+not\s+exists)?\s+(?:(`?[\w$]+`?)\.)?(`?[\w$]+`?)\s*\((.+)\)$/i);
      if (!tm) return { ok: false, msg: "Check CREATE TABLE Books (...) syntax." };
      var tbl = unquoteIdent(tm[2]);
      if (tbl !== "Books") return { ok: false, msg: "Table name is case-sensitive: expected 'Books'." };
      if (!/book_id\s+(int|integer)/i.test(lower) || lower.indexOf("primary") === -1 || lower.indexOf("key") === -1)
        return { ok: false, msg: "Column 'book_id' must be INT PRIMARY KEY." };
      if (!/title\s+(varchar|char)\s*\(\s*120\s*\)/i.test(lower) || lower.indexOf("not null") === -1)
        return { ok: false, msg: "Column 'title' must be VARCHAR(120) NOT NULL." };
      if (!/price\s+(int|integer)/i.test(lower))
        return { ok: false, msg: "Column 'price' must be INT." };
      return { ok: true };
    }
    if (taskId === "p2_d") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+add(?:\s+column)?\s+(`?[\w$]+`?)\s+varchar\s*\(\s*80\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: ALTER TABLE Books ADD author VARCHAR(80);" };
      var tbl = unquoteIdent(m[1]), col = unquoteIdent(m[2]);
      if (tbl !== "Books") return { ok: false, msg: "Table name is case-sensitive: expected 'Books'." };
      if (col.toLowerCase() !== "author") return { ok: false, msg: "Column name must be 'author'." };
      return { ok: true };
    }
    if (taskId === "p2_e") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+modify(?:\s+column)?\s+(`?[\w$]+`?)\s+decimal\s*\(\s*8\s*,\s*2\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: ALTER TABLE Books MODIFY price DECIMAL(8,2);" };
      var tbl = unquoteIdent(m[1]), col = unquoteIdent(m[2]);
      if (tbl !== "Books") return { ok: false, msg: "Table name is case-sensitive: expected 'Books'." };
      if (col.toLowerCase() !== "price") return { ok: false, msg: "Column name must be 'price'." };
      return { ok: true };
    }
    if (taskId === "p2_f") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+rename\s+column\s+(`?[\w$]+`?)\s+to\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: ALTER TABLE Books RENAME COLUMN title TO book_title;" };
      var tbl = unquoteIdent(m[1]), c1 = unquoteIdent(m[2]), c2 = unquoteIdent(m[3]);
      if (tbl !== "Books") return { ok: false, msg: "Table name is case-sensitive: expected 'Books'." };
      if (c1.toLowerCase() !== "title" || c2.toLowerCase() !== "book_title")
        return { ok: false, msg: "Expected renaming from 'title' to 'book_title'." };
      return { ok: true };
    }
    if (taskId === "p2_g") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+rename\s+to\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: ALTER TABLE Books RENAME TO LibraryBooks;" };
      var t1 = unquoteIdent(m[1]), t2 = unquoteIdent(m[2]);
      if (t1 !== "Books") return { ok: false, msg: "Original table name is case-sensitive: expected 'Books'." };
      if (t2 !== "LibraryBooks") return { ok: false, msg: "New table name is case-sensitive: expected 'LibraryBooks'." };
      return { ok: true };
    }

    /* ---- PRACTICE 3: INSERT & BASIC SELECT ---- */
    if (taskId === "p3_a") {
      var m = s.match(/^insert\s+into\s+(`?[\w$]+`?)(?:\s*\(\s*std_id\s*,\s*name\s*,\s*address\s*,\s*class\s*\))?\s+values\s*\(\s*104\s*,\s*'diya'\s*,\s*'bharatpur'\s*,\s*10\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: INSERT INTO Students (Std_Id, Name, Address, Class) VALUES (104, 'Diya', 'Bharatpur', 10);" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p3_b") {
      var m = s.match(/^insert\s+into\s+(`?[\w$]+`?)(?:\s*\(\s*std_id\s*,\s*name\s*,\s*address\s*,\s*class\s*\))?\s+values\s*\(\s*105\s*,\s*'eshan'\s*,\s*'butwal'\s*,\s*8\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: INSERT INTO Students (Std_Id, Name, Address, Class) VALUES (105, 'Eshan', 'Butwal', 8);" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p3_c") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Students;" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p3_d") {
      var m = s.match(/^select\s+name\s*,\s*address\s+from\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT Name, Address FROM Students;" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p3_e") {
      var m = s.match(/^select\s+std_id\s*,\s*name\s*,\s*class\s+from\s+(`?[\w$]+`?)$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT Std_Id, Name, Class FROM Students;" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }

    /* ---- PRACTICE 4: WHERE & COMPARISON OPERATORS ---- */
    if (taskId === "p4_a") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+post\s*=\s*'dba'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Post = 'DBA';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p4_b") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+salary\s*>\s*60000$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Salary > 60000;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p4_c") {
      var m = s.match(/^select\s+emp_id\s*,\s*name\s*,\s*age\s+from\s+(`?[\w$]+`?)\s+where\s+age\s*<=\s*40$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT Emp_Id, Name, Age FROM Employee WHERE Age <= 40;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p4_d") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+address\s*(?:!=|<>)\s*'kathmandu'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Address != 'Kathmandu'; (or <>)" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p4_e") {
      var m = s.match(/^select\s+name\s*,\s*salary\s+from\s+(`?[\w$]+`?)\s+where\s+address\s*=\s*'pokhara'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT Name, Salary FROM Employee WHERE Address = 'Pokhara';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }

    /* ---- PRACTICE 5: LIKE & WILDCARDS ---- */
    if (taskId === "p5_a") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+name\s+like\s+'s%'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Students WHERE Name LIKE 'S%';" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p5_b") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+name\s+like\s+'%a'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Students WHERE Name LIKE '%a';" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p5_c") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+address\s+like\s+'_a%'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Students WHERE Address LIKE '_a%';" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p5_d") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+name\s+like\s+'%am%'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Students WHERE Name LIKE '%am%';" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }
    if (taskId === "p5_e") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+name\s+like\s+'____'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Students WHERE Name LIKE '____';" };
      if (unquoteIdent(m[1]) !== "Students") return { ok: false, msg: "Table name is case-sensitive: expected 'Students'." };
      return { ok: true };
    }

    /* ---- PRACTICE 6: ORDER BY & LOGICAL OPERATORS ---- */
    if (taskId === "p6_a") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+order\s+by\s+name(?:\s+asc)?$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee ORDER BY Name ASC;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p6_b") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+order\s+by\s+salary\s+desc$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee ORDER BY Salary DESC;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p6_c") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+post\s*=\s*'manager'\s+and\s+address\s*=\s*'kathmandu'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Post = 'Manager' AND Address = 'Kathmandu';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p6_d") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+address\s*=\s*'dharan'\s+or\s+address\s*=\s*'surkhet'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Address = 'Dharan' OR Address = 'Surkhet';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p6_e") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+not\s+address\s*=\s*'pokhara'$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE NOT Address = 'Pokhara';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }

    /* ---- PRACTICE 7: SPECIAL OPERATORS (BETWEEN, IN, IS NULL) ---- */
    if (taskId === "p7_a") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+salary\s+between\s+50000\s+and\s+75000$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Salary BETWEEN 50000 AND 75000;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p7_b") {
      var m = s.match(/^select\s+emp_id\s*,\s*name\s*,\s*age\s+from\s+(`?[\w$]+`?)\s+where\s+age\s+between\s+30\s+and\s+45$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT Emp_Id, Name, Age FROM Employee WHERE Age BETWEEN 30 AND 45;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p7_c") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+post\s+in\s*\(\s*'manager'\s*,\s*'dba'\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Post IN ('Manager', 'DBA');" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p7_d") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+address\s+in\s*\(\s*'kathmandu'\s*,\s*'pokhara'\s*,\s*'lalitpur'\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Address IN ('Kathmandu', 'Pokhara', 'Lalitpur');" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p7_e") {
      var m = s.match(/^select\s+\*\s+from\s+(`?[\w$]+`?)\s+where\s+address\s+is\s+null$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT * FROM Employee WHERE Address IS NULL;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }

    /* ---- PRACTICE 8: UPDATE & DELETE ---- */
    if (taskId === "p8_a") {
      var m = s.match(/^update\s+(`?[\w$]+`?)\s+set\s+address\s*=\s*'lalitpur'\s+where\s+emp_id\s*=\s*326$/i);
      if (!m) return { ok: false, msg: "Expected: UPDATE Employee SET Address = 'Lalitpur' WHERE Emp_Id = 326;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p8_b") {
      var m = s.match(/^update\s+(`?[\w$]+`?)\s+set\s+salary\s*=\s*salary\s*\+\s*5000\s+where\s+post\s*=\s*'officer'$/i);
      if (!m) return { ok: false, msg: "Expected: UPDATE Employee SET Salary = Salary + 5000 WHERE Post = 'Officer';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p8_c") {
      var m = s.match(/^update\s+(`?[\w$]+`?)\s+set/i);
      if (!m) return { ok: false, msg: "Expected: UPDATE Employee SET Salary = Salary + 0.1 * Salary WHERE Post = 'DBA';" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      var okPct = compact === "updateemployeesetsalary=salary+0.1*salarywherepost='dba'" ||
                  compact === "updateemployeesetsalary=salary+salary*0.1wherepost='dba'" ||
                  compact === "updateemployeesetsalary=salary*1.1wherepost='dba'" ||
                  compact === "updateemployeesetsalary=salary+salary*10/100wherepost='dba'" ||
                  compact === "updateemployeesetsalary=salary+(salary*10/100)wherepost='dba'";
      if (!okPct)
        return { ok: false, msg: "Expected: UPDATE Employee SET Salary = Salary + 0.1 * Salary WHERE Post = 'DBA';" };
      return { ok: true };
    }
    if (taskId === "p8_d") {
      var m = s.match(/^delete\s+from\s+(`?[\w$]+`?)\s+where\s+emp_id\s*=\s*590$/i);
      if (!m) return { ok: false, msg: "Expected: DELETE FROM Employee WHERE Emp_Id = 590;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }
    if (taskId === "p8_e") {
      var m = s.match(/^delete\s+from\s+(`?[\w$]+`?)\s+where\s+age\s*>\s*58$/i);
      if (!m) return { ok: false, msg: "Expected: DELETE FROM Employee WHERE Age > 58;" };
      if (unquoteIdent(m[1]) !== "Employee") return { ok: false, msg: "Table name is case-sensitive: expected 'Employee'." };
      return { ok: true };
    }

    /* ---- PRACTICE 9: MIXED EXAM CHALLENGE ---- */
    if (taskId === "p9_a") {
      var tm = s.match(/^create\s+table(?:\s+if\s+not\s+exists)?\s+(?:(`?[\w$]+`?)\.)?(`?[\w$]+`?)\s*\((.+)\)$/i);
      if (!tm) return { ok: false, msg: "Check CREATE TABLE Teachers (...) syntax." };
      var tbl = unquoteIdent(tm[2]);
      if (tbl !== "Teachers") return { ok: false, msg: "Table name is case-sensitive: expected 'Teachers'." };
      if (!/teacher_id\s+(int|integer)/i.test(lower) || lower.indexOf("primary") === -1 || lower.indexOf("key") === -1)
        return { ok: false, msg: "Column 'teacher_id' must be INT PRIMARY KEY." };
      if (!/teacher_name\s+(varchar|char)\s*\(\s*60\s*\)/i.test(lower) || lower.indexOf("not null") === -1)
        return { ok: false, msg: "Column 'teacher_name' must be VARCHAR(60) NOT NULL." };
      if (!/subject\s+(varchar|char)\s*\(\s*40\s*\)\s+default\s+'computer'/i.test(lower))
        return { ok: false, msg: "Column 'subject' must be VARCHAR(40) DEFAULT 'Computer'." };
      if (!/salary\s+(int|integer)/i.test(lower) || !/check\s*\(\s*salary\s*>\s*0\s*\)/i.test(lower))
        return { ok: false, msg: "Column 'salary' must be INT with CHECK (salary > 0)." };
      return { ok: true };
    }
    if (taskId === "p9_b") {
      var m = s.match(/^insert\s+into\s+(`?[\w$]+`?)(?:\s*\(\s*teacher_id\s*,\s*teacher_name\s*,\s*subject\s*,\s*salary\s*\))?\s+values\s*\(\s*1\s*,\s*'suman'\s*,\s*'science'\s*,\s*45000\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: INSERT INTO Teachers (teacher_id, teacher_name, subject, salary) VALUES (1, 'Suman', 'Science', 45000);" };
      if (unquoteIdent(m[1]) !== "Teachers") return { ok: false, msg: "Table name is case-sensitive: expected 'Teachers'." };
      return { ok: true };
    }
    if (taskId === "p9_c") {
      var m = s.match(/^select\s+teacher_id\s*,\s*teacher_name\s*,\s*salary\s+from\s+(`?[\w$]+`?)\s+where\s+subject\s*=\s*'computer'\s+and\s+salary\s*>=\s*40000$/i);
      if (!m) return { ok: false, msg: "Expected: SELECT teacher_id, teacher_name, salary FROM Teachers WHERE subject = 'Computer' AND salary >= 40000;" };
      if (unquoteIdent(m[1]) !== "Teachers") return { ok: false, msg: "Table name is case-sensitive: expected 'Teachers'." };
      return { ok: true };
    }
    if (taskId === "p9_d") {
      var m = s.match(/^alter\s+table\s+(`?[\w$]+`?)\s+add(?:\s+column)?\s+(`?[\w$]+`?)\s+varchar\s*\(\s*15\s*\)$/i);
      if (!m) return { ok: false, msg: "Expected: ALTER TABLE Teachers ADD phone VARCHAR(15);" };
      var tbl = unquoteIdent(m[1]), col = unquoteIdent(m[2]);
      if (tbl !== "Teachers") return { ok: false, msg: "Table name is case-sensitive: expected 'Teachers'." };
      if (col.toLowerCase() !== "phone") return { ok: false, msg: "Column name must be 'phone'." };
      return { ok: true };
    }
    if (taskId === "p9_e") {
      var m = s.match(/^update\s+(`?[\w$]+`?)\s+set\s+salary\s*=\s*50000\s+where\s+teacher_id\s*=\s*1$/i);
      if (!m) return { ok: false, msg: "Expected: UPDATE Teachers SET salary = 50000 WHERE teacher_id = 1;" };
      if (unquoteIdent(m[1]) !== "Teachers") return { ok: false, msg: "Table name is case-sensitive: expected 'Teachers'." };
      return { ok: true };
    }
    if (taskId === "p9_f") {
      var m = s.match(/^delete\s+from\s+(`?[\w$]+`?)\s+where\s+salary\s*<\s*30000$/i);
      if (!m) return { ok: false, msg: "Expected: DELETE FROM Teachers WHERE salary < 30000;" };
      if (unquoteIdent(m[1]) !== "Teachers") return { ok: false, msg: "Table name is case-sensitive: expected 'Teachers'." };
      return { ok: true };
    }

    return { ok: false, msg: "Unknown task." };
  }

  /* ── Practice Set Tab Switching (Practice 1 .. Practice 9) ─── */
  document.querySelectorAll(".ddl-tab").forEach(function(tab){
    tab.addEventListener("click", function(){
      var pset = tab.dataset.pset;
      document.querySelectorAll(".ddl-tab").forEach(function(t){
        t.classList.toggle("active", t === tab);
      });
      document.querySelectorAll(".ddl-panel").forEach(function(p){
        p.classList.toggle("active", p.dataset.panel === pset);
      });
      var mainEl = document.getElementById("main");
      if (mainEl) mainEl.scrollTop = 0;
    });
  });

  /* ── Q&A Check for all Practice SQL boxes ─── */
  window.ddlCheck = function(task) {
    var input = document.getElementById("ddl_" + task);
    var fb    = document.getElementById("ddl_fb_" + task);
    if (!input || !fb) return;
    var sql = (input.value || "").trim();
    var res = validateSqlTask(task, sql);
    fb.className = "ddl-feedback " + (res.ok ? "ok" : "err");
    fb.textContent = res.ok ? "Yes. Correct." : res.msg;
  };

  document.querySelectorAll("input.ddl-answer-box").forEach(function(inp){
    inp.addEventListener("keydown", function(e){
      if (e.key === "Enter") {
        e.preventDefault();
        var id = inp.id.replace("ddl_", "");
        if (window.ddlCheck) window.ddlCheck(id);
      }
    });
  });
})();
