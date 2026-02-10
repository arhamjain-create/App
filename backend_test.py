import requests
import sys
from datetime import datetime
import json
import subprocess
import uuid

class AuthenticatedBudgetPlannerAPITester:
    def __init__(self, base_url="https://monthly-budget-88.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_base = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Auth data
        self.session_token = None
        self.user_id = None
        
        # Store test data IDs
        self.test_category_id = None
        self.test_transaction_id = None
        self.test_goal_id = None

    def log_test(self, name, success, details="", response_data=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            status = "✅ PASS"
        else:
            status = "❌ FAIL"
        
        result = {
            "name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        }
        self.test_results.append(result)
        print(f"{status} - {name}: {details}")
        return success

    def run_request(self, method, endpoint, expected_status, data=None, params=None, require_auth=True):
        """Make HTTP request and validate response"""
        url = f"{self.api_base}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        # Add auth header if required and available
        if require_auth and self.session_token:
            headers['Authorization'] = f'Bearer {self.session_token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)
            
            success = response.status_code == expected_status
            response_data = None
            
            if response.headers.get('content-type', '').startswith('application/json'):
                try:
                    response_data = response.json()
                except:
                    response_data = None
            
            return success, response_data, response.status_code
            
        except Exception as e:
            return False, str(e), 0

    def setup_test_user(self):
        """Create test user and session in MongoDB"""
        try:
            timestamp = int(datetime.now().timestamp())
            self.user_id = f"test-user-{timestamp}"
            self.session_token = f"test_session_{timestamp}"
            
            # Create test user and session using MongoDB
            mongo_script = f"""
use('test_database');
db.users.insertOne({{
  user_id: '{self.user_id}',
  email: 'test.user.{timestamp}@example.com',
  name: 'Test User {timestamp}',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
}});
db.user_sessions.insertOne({{
  user_id: '{self.user_id}',
  session_token: '{self.session_token}',
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
}});
print('Test user setup complete');
"""
            
            result = subprocess.run(['mongosh', '--eval', mongo_script], 
                                  capture_output=True, text=True)
            success = result.returncode == 0
            return self.log_test("Setup Test User", success, 
                               f"User ID: {self.user_id}, Session: {self.session_token[:20]}...")
        except Exception as e:
            return self.log_test("Setup Test User", False, f"Error: {str(e)}")

    def cleanup_test_user(self):
        """Remove test user and session from MongoDB"""
        try:
            mongo_script = f"""
use('test_database');
db.users.deleteOne({{user_id: '{self.user_id}'}});
db.user_sessions.deleteOne({{user_id: '{self.user_id}'}});
print('Test user cleanup complete');
"""
            result = subprocess.run(['mongosh', '--eval', mongo_script], 
                                  capture_output=True, text=True)
            success = result.returncode == 0
            return self.log_test("Cleanup Test User", success, "Test user data removed")
        except Exception as e:
            return self.log_test("Cleanup Test User", False, f"Error: {str(e)}")

    def test_auth_me(self):
        """Test /api/auth/me endpoint"""
        success, data, status = self.run_request('GET', 'auth/me', 200)
        has_user_data = success and data and 'user_id' in data and 'email' in data
        return self.log_test("Auth Me", has_user_data, 
                           f"Status: {status}, User data: {data.get('email', 'None') if data else 'None'}")

    def test_auth_required(self):
        """Test that endpoints require authentication"""
        # Temporarily clear session token
        temp_token = self.session_token
        self.session_token = None
        
        success, data, status = self.run_request('GET', 'transactions', 401)
        
        # Restore token
        self.session_token = temp_token
        
        return self.log_test("Auth Required", success, 
                           f"Unauthorized request properly rejected with status: {status}")

    def test_logout(self):
        """Test logout endpoint"""
        success, data, status = self.run_request('POST', 'auth/logout', 200)
        return self.log_test("Logout", success, f"Status: {status}")

    def test_initialization(self):
        """Test app initialization - removed as it doesn't exist in auth version"""
        return self.log_test("App Initialization", True, "Skipped - not applicable with auth")

    def test_get_categories(self):
        """Test getting categories"""
        success, data, status = self.run_request('GET', 'categories', 200)
        has_data = success and isinstance(data, list) and len(data) > 0
        # Check that categories are user-specific
        user_specific = True
        if has_data:
            for cat in data:
                if 'user_id' not in cat or cat['user_id'] != self.user_id:
                    user_specific = False
                    break
        
        return self.log_test("Get Categories", has_data and user_specific, 
                           f"Status: {status}, Categories count: {len(data) if data else 0}, User-specific: {user_specific}")

    def test_create_category(self):
        """Test creating a new category"""
        category_data = {
            "name": f"Test Category {datetime.now().strftime('%H%M%S')}",
            "type": "expense",
            "color": "#FF5733",
            "icon": "TestIcon"
        }
        
        success, data, status = self.run_request('POST', 'categories', 200, category_data)
        if success and data and 'id' in data:
            self.test_category_id = data['id']
            # Verify user_id is set correctly
            user_id_correct = data.get('user_id') == self.user_id
        else:
            user_id_correct = False
        
        return self.log_test("Create Category", success and user_id_correct, 
                           f"Status: {status}, Category ID: {data.get('id') if data else None}, User ID correct: {user_id_correct}")

    def test_create_transaction(self):
        """Test creating a transaction"""
        # First get a category
        success, categories, _ = self.run_request('GET', 'categories', 200)
        if not categories or len(categories) == 0:
            return self.log_test("Create Transaction", False, "No categories available")
        
        category = categories[0]
        transaction_data = {
            "amount": 25.99,
            "type": category['type'],
            "category_id": category['id'],
            "category_name": category['name'],
            "description": "Test transaction",
            "date": datetime.now().strftime('%Y-%m-%d')
        }
        
        success, data, status = self.run_request('POST', 'transactions', 200, transaction_data)
        if success and data and 'id' in data:
            self.test_transaction_id = data['id']
            # Verify user_id is set correctly
            user_id_correct = data.get('user_id') == self.user_id
        else:
            user_id_correct = False
        
        return self.log_test("Create Transaction", success and user_id_correct, 
                           f"Status: {status}, Transaction ID: {data.get('id') if data else None}, User ID correct: {user_id_correct}")

    def test_get_transactions(self):
        """Test getting transactions"""
        success, data, status = self.run_request('GET', 'transactions', 200)
        # Verify transactions are user-specific
        user_specific = True
        if success and data:
            for trans in data:
                if 'user_id' not in trans or trans['user_id'] != self.user_id:
                    user_specific = False
                    break
        
        return self.log_test("Get Transactions", success and user_specific, 
                           f"Status: {status}, Transactions count: {len(data) if data else 0}, User-specific: {user_specific}")

    def test_get_transactions_with_filter(self):
        """Test getting transactions with date filter"""
        params = {
            'start_date': '2024-01-01',
            'end_date': '2024-12-31'
        }
        success, data, status = self.run_request('GET', 'transactions', 200, params=params)
        return self.log_test("Get Transactions with Filter", success, 
                           f"Status: {status}, Filtered transactions count: {len(data) if data else 0}")

    def test_create_budget_goal(self):
        """Test creating a budget goal"""
        # Get expense categories
        success, categories, _ = self.run_request('GET', 'categories', 200)
        if not categories:
            return self.log_test("Create Budget Goal", False, "No categories available")
        
        expense_cats = [c for c in categories if c['type'] == 'expense']
        if not expense_cats:
            return self.log_test("Create Budget Goal", False, "No expense categories available")
        
        category = expense_cats[0]
        goal_data = {
            "category_id": category['id'],
            "category_name": category['name'],
            "limit": 500.00,
            "period": "monthly"
        }
        
        success, data, status = self.run_request('POST', 'budget-goals', 200, goal_data)
        if success and data and 'id' in data:
            self.test_goal_id = data['id']
            # Verify user_id is set correctly
            user_id_correct = data.get('user_id') == self.user_id
        else:
            user_id_correct = False
        
        return self.log_test("Create Budget Goal", success and user_id_correct, 
                           f"Status: {status}, Goal ID: {data.get('id') if data else None}, User ID correct: {user_id_correct}")

    def test_get_budget_goals(self):
        """Test getting budget goals"""
        success, data, status = self.run_request('GET', 'budget-goals', 200)
        # Verify goals are user-specific
        user_specific = True
        if success and data:
            for goal in data:
                if 'user_id' not in goal or goal['user_id'] != self.user_id:
                    user_specific = False
                    break
        
        return self.log_test("Get Budget Goals", success and user_specific, 
                           f"Status: {status}, Goals count: {len(data) if data else 0}, User-specific: {user_specific}")

    def test_get_summary(self):
        """Test getting summary data"""
        success, data, status = self.run_request('GET', 'summary', 200)
        has_required_fields = success and data and all(field in data for field in 
                                                     ['total_income', 'total_expense', 'balance'])
        return self.log_test("Get Summary", has_required_fields, 
                           f"Status: {status}, Summary data: {data if data else 'None'}")

    def test_export_csv(self):
        """Test CSV export"""
        try:
            url = f"{self.api_base}/export/csv"
            headers = {'Authorization': f'Bearer {self.session_token}'} if self.session_token else {}
            response = requests.get(url, headers=headers)
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            return self.log_test("Export CSV", success, 
                               f"Status: {response.status_code}, Content-Type: {response.headers.get('content-type')}")
        except Exception as e:
            return self.log_test("Export CSV", False, f"Error: {str(e)}")

    def test_delete_transaction(self):
        """Test deleting a transaction"""
        if not self.test_transaction_id:
            return self.log_test("Delete Transaction", False, "No test transaction to delete")
        
        success, data, status = self.run_request('DELETE', f'transactions/{self.test_transaction_id}', 200)
        return self.log_test("Delete Transaction", success, f"Status: {status}")

    def test_delete_category(self):
        """Test deleting a category"""
        if not self.test_category_id:
            return self.log_test("Delete Category", False, "No test category to delete")
        
        success, data, status = self.run_request('DELETE', f'categories/{self.test_category_id}', 200)
        return self.log_test("Delete Category", success, f"Status: {status}")

    def test_delete_budget_goal(self):
        """Test deleting a budget goal"""
        if not self.test_goal_id:
            return self.log_test("Delete Budget Goal", False, "No test goal to delete")
        
        success, data, status = self.run_request('DELETE', f'budget-goals/{self.test_goal_id}', 200)
        return self.log_test("Delete Budget Goal", success, f"Status: {status}")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Authenticated Budget Planner API Tests...\n")
        
        # Setup test user first
        if not self.setup_test_user():
            print("❌ Failed to setup test user. Aborting tests.")
            return False
        
        try:
            # Auth tests
            self.test_auth_me()
            self.test_auth_required()
            
            # Core functionality tests
            self.test_get_categories()
            self.test_create_category()
            self.test_create_transaction()
            self.test_get_transactions()
            self.test_get_transactions_with_filter()
            self.test_create_budget_goal()
            self.test_get_budget_goals()
            self.test_get_summary()
            self.test_export_csv()
            
            # Cleanup tests
            self.test_delete_transaction()
            self.test_delete_budget_goal()
            self.test_delete_category()
            
            # Auth cleanup
            self.test_logout()
            
        finally:
            # Always cleanup test user
            self.cleanup_test_user()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = AuthenticatedBudgetPlannerAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())