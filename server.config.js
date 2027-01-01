// The tables and SQL functions the browser may reach through /api. The database still
// checks grants and row-level security on every request.
export default {
  name: 'Recipe Forge', // used in emails until an admin sets a name
  tables: ['profiles', 'registrations', 'page_views', 'removal_requests', 'app_settings',
    'recipes', 'recipe_categories', 'recipe_category_assignments', 'meal_plans', 'meal_plan_items', 'shopping_lists', 'shopping_list_items',
    'recipe_ratings', 'user_preferences', 'recipe_collections', 'recipe_collection_items', 'private_messages', 'recipe_gifts', 'recipe_swap_requests'],
  functions: ['admin_exists', 'admin_users', 'admin_set_disabled', 'admin_set_admin', 'admin_save_settings',
    'admin_activity', 'admin_stats', 'admin_handle_removal',
    'generate_shopping_list', 'save_planner_week', 'get_recipe_rating_stats', 'my_messages', 'my_gifts', 'my_swaps', 'send_message'],
}
