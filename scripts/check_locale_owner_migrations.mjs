// Guard exact B01 leaf migrations without claiming full namespace or Hindi parity.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const owners = [
  ['admin_attendance/attendance_reports', 'admin_attendance_reports', ['exportContractBlocked'], ['reports.admin_reports_main.exportContractBlocked']],
  ['admin_finance/finance_payroll_report', 'admin_finance_payroll_report', ['exportContractBlocked'], ['reports.admin_reports_main.exportContractBlocked']],
  ['admin_finance/finance_revenue_report', 'admin_finance_revenue_report', ['exportContractBlocked'], ['reports.admin_reports_main.exportContractBlocked']],
  ['admin_finance/finance_profit_and_loss_report', 'admin_finance_profit_and_loss_report', ['exportContractBlocked'], ['reports.admin_reports_main.exportContractBlocked']],
  ['admin_billing/billing_subscriptions_overview', 'admin_billing_subscriptions_overview', ['financialAmountHidden'], ['AdminAuditRepair.financialAmountHidden']],
  ['admin_billing/billing_subscription_invoices', 'admin_billing_subscription_invoices', ['financialAmountHidden'], ['AdminAuditRepair.financialAmountHidden']],
  ['admin_billing/billing_subscription_payment_methods', 'admin_billing_subscription_payment_methods', ['financialAmountHidden', 'requestFailed'], ['AdminAuditRepair.financialAmountHidden', 'subscriptions.AdminRepair.requestFailed']],
  ['admin_billing/billing_subscription_plans', 'admin_billing_subscription_plans', ['financialAmountHidden', 'requestFailed'], ['AdminAuditRepair.financialAmountHidden', 'subscriptions.AdminRepair.requestFailed']],
];

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

let failures = 0;
for (const [leaf, namespace, keys, retired] of owners) {
  const owner = join('src/app/frontend_admin', leaf);
  for (const lang of ['en', 'hi']) {
    const messages = JSON.parse(readFileSync(join(owner, 'locales', namespace + '_' + lang + '.json'), 'utf8'));
    for (const key of keys) {
      if (typeof messages[namespace]?.[key] !== 'string' || !messages[namespace][key].trim()) {
        process.stderr.write('Missing migrated translation: ' + namespace + '.' + key + ' (' + lang + ')\n');
        failures++;
      }
    }
    for (const old of retired) {
      if (old.split('.').reduce((value, part) => value?.[part], messages) !== undefined) {
        process.stderr.write('Retired translation still present: ' + owner + ' ' + old + ' (' + lang + ')\n');
        failures++;
      }
    }
  }
  for (const file of files(owner).filter(path => /\.[cm]?[jt]sx?$/.test(path))) {
    const source = readFileSync(file, 'utf8');
    for (const old of retired) if (source.includes(old)) {
      process.stderr.write('Stale migrated translation consumer: ' + file + ' ' + old + '\n');
      failures++;
    }
  }
}
process.stdout.write('Checked ' + owners.length + ' scoped locale owners in EN/HI; ' + failures + ' migration violations.\n');
if (failures) process.exitCode = 1;
