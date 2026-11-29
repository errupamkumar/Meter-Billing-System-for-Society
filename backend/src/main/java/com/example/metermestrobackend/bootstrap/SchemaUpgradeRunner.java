package com.example.metermestrobackend.bootstrap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.List;

/**
 * Small, idempotent schema upgrades that Hibernate's ddl-auto=update cannot do (it never drops
 * constraints). Runs at start-up, logs what it changed, and is a no-op on fresh databases.
 *
 * <ol>
 *   <li>Bill numbers used to be unique across the whole platform; they are now unique per society
 *       ({@code uk_bill_society_number}). Existing SQL Server databases still carry the old single-column
 *       unique constraint on {@code bill.bill_number}, which would stop two societies using "001/26-27".</li>
 * </ol>
 */
@Component
@Order(0)
public class SchemaUpgradeRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaUpgradeRunner.class);

    private final DataSource dataSource;

    public SchemaUpgradeRunner(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) {
        try (Connection c = dataSource.getConnection()) {
            String product = c.getMetaData().getDatabaseProductName();
            if (product == null || !product.toLowerCase().contains("sql server")) return;
        } catch (Exception e) {
            log.warn("[schema-upgrade] could not read database metadata: {}", e.getMessage());
            return;
        }
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        try {
            List<String> constraints = jdbc.queryForList("""
                    SELECT kc.name FROM sys.key_constraints kc
                    JOIN sys.index_columns ic ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
                    JOIN sys.columns col ON col.object_id = ic.object_id AND col.column_id = ic.column_id
                    WHERE kc.type = 'UQ' AND kc.parent_object_id = OBJECT_ID('bill')
                    GROUP BY kc.name
                    HAVING COUNT(*) = 1 AND MAX(col.name) = 'bill_number'""", String.class);
            for (String name : constraints) {
                if (!name.matches("[A-Za-z0-9_]+")) continue;
                jdbc.execute("ALTER TABLE bill DROP CONSTRAINT " + name);
                log.info("[schema-upgrade] dropped platform-wide unique constraint {} on bill.bill_number (now unique per society)", name);
            }
        } catch (Exception e) {
            log.warn("[schema-upgrade] bill number constraint check skipped: {}", e.getMessage());
        }
    }
}
