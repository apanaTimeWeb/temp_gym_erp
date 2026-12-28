// RESPONSIBILITY: Local RAG markdown formatter for library-diet-plans GET ?format=rag routes (Rule 117).
import type {
  DietMealWire,
  DietPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';

function formatMealLine(meal: DietMealWire): string {
  if (typeof meal === 'string') return meal;
  return [meal.time, meal.name ?? meal.items ?? meal.description].filter(Boolean).join(': ') || 'Meal entry';
}

function formatNum(value: number | undefined, unit: string): string {
  return value !== undefined ? `${value}${unit}` : 'N/A';
}

/** Formats paginated diet plans as clean UTF-8 markdown. */
export function mapDietPlansListToRag(payload: {
  readonly dietPlans: DietPlanWire[];
  readonly total: number;
}): string {
  const lines = [`# Diet Plans (${payload.total} total)`, ''];
  if (payload.dietPlans.length === 0) {
    lines.push('_No diet plans matched the current filters._');
    return lines.join('\n');
  }
  for (const d of payload.dietPlans) {
    const flag = d.deletionRequested ? ' [DELETION REQUESTED]' : '';
    lines.push(
      `- **${d.name}** (${d.goal})${flag} — ${formatNum(d.calories, ' kcal')}, P:${formatNum(d.protein, 'g')} C:${formatNum(d.carbs, 'g')} F:${formatNum(d.fats, 'g')}, ${d.meals.length} meal(s)`,
    );
  }
  return lines.join('\n');
}

/** Formats one diet plan detail as clean UTF-8 markdown. */
export function mapDietPlanDetailToRag(d: DietPlanWire): string {
  const mealsList = d.meals.length > 0 ? d.meals.map(formatMealLine).join('; ') : 'None';
  return [
    `# ${d.name}`,
    `- **Goal:** ${d.goal}`,
    `- **Calories:** ${formatNum(d.calories, ' kcal')}`,
    `- **Macros:** P ${formatNum(d.protein, 'g')} / C ${formatNum(d.carbs, 'g')} / F ${formatNum(d.fats, 'g')}`,
    `- **Description:** ${d.description ?? 'N/A'}`,
    `- **Meals:** ${mealsList}`,
    `- **Active:** ${d.isActive ? 'Yes' : 'No'}`,
    `- **Deletion Requested:** ${d.deletionRequested ? 'Yes' : 'No'}`,
  ].join('\n');
}
