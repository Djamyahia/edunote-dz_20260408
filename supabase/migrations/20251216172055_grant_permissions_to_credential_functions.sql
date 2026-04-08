/*
  # Grant permissions to credential functions
  
  1. Permissions
    - Grant execute permission on create_user_with_credentials to anon and authenticated
    - Grant execute permission on generate_username to anon and authenticated
    - Grant execute permission on generate_temp_password to anon and authenticated
*/

-- Grant permissions for create_user_with_credentials
GRANT EXECUTE ON FUNCTION create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION create_user_with_credentials(uuid, text, text, text, text, text, text, date, text, text, text) TO authenticated;

-- Grant permissions for generate_username
GRANT EXECUTE ON FUNCTION generate_username(text, text, uuid) TO anon;
GRANT EXECUTE ON FUNCTION generate_username(text, text, uuid) TO authenticated;

-- Grant permissions for generate_temp_password
GRANT EXECUTE ON FUNCTION generate_temp_password() TO anon;
GRANT EXECUTE ON FUNCTION generate_temp_password() TO authenticated;