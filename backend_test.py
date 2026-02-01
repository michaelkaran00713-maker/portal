#!/usr/bin/env python3
"""
Backend API Testing for School ERP Platform
Tests tRPC endpoints through the frontend proxy
"""

import requests
import json
import sys
from datetime import datetime

class SchoolERPTester:
    def __init__(self, base_url="https://edusphere-mvp.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.auth_token = None

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        if details:
            print(f"   Details: {details}")

    def test_trpc_endpoint(self, procedure, input_data=None, expected_success=True):
        """Test a tRPC procedure"""
        url = f"{self.base_url}/api/trpc/{procedure}"
        
        # For queries, use GET with input as query param
        if input_data is None:
            response = self.session.get(url)
        else:
            # For mutations, use POST
            if "mutation" in procedure or procedure.endswith("create") or procedure.endswith("login"):
                response = self.session.post(url, json={"json": input_data})
            else:
                # For queries with input, use GET with query params
                response = self.session.get(url, params={"input": json.dumps({"json": input_data})})
        
        success = response.status_code == 200 if expected_success else response.status_code != 200
        
        try:
            data = response.json() if response.content else {}
        except:
            data = {"error": "Invalid JSON response"}
            
        return success, response.status_code, data

    def test_basic_connectivity(self):
        """Test if the frontend is accessible"""
        try:
            response = self.session.get(self.base_url, timeout=10)
            success = response.status_code == 200
            self.log_test("Frontend Connectivity", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Frontend Connectivity", False, str(e))
            return False

    def test_auth_login(self):
        """Test admin login"""
        login_data = {
            "email": "admin@school.com",
            "password": "admin"
        }
        
        success, status_code, data = self.test_trpc_endpoint("auth.login", login_data)
        
        if success and data.get("result", {}).get("data", {}).get("success"):
            user_data = data.get("result", {}).get("data", {}).get("user", {})
            self.log_test("Admin Login", True, f"Logged in as: {user_data.get('name', 'Unknown')}")
            
            # Extract auth token from cookies if available
            if 'Set-Cookie' in self.session.cookies:
                self.auth_token = "authenticated"
            return True
        else:
            self.log_test("Admin Login", False, f"Status: {status_code}, Response: {data}")
            return False

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        success, status_code, data = self.test_trpc_endpoint("dashboard.getStats")
        
        if success:
            stats = data.get("result", {}).get("data", {})
            self.log_test("Dashboard Stats", True, f"Stats retrieved: {list(stats.keys()) if stats else 'Empty'}")
        else:
            self.log_test("Dashboard Stats", False, f"Status: {status_code}")

    def test_users_list(self):
        """Test users list endpoint"""
        success, status_code, data = self.test_trpc_endpoint("users.getAll")
        
        if success:
            users = data.get("result", {}).get("data", [])
            self.log_test("Users List", True, f"Found {len(users)} users")
        else:
            self.log_test("Users List", False, f"Status: {status_code}")

    def test_students_list(self):
        """Test students list endpoint"""
        success, status_code, data = self.test_trpc_endpoint("students.getAll")
        
        if success:
            students = data.get("result", {}).get("data", [])
            self.log_test("Students List", True, f"Found {len(students)} students")
        else:
            self.log_test("Students List", False, f"Status: {status_code}")

    def test_classes_list(self):
        """Test classes list endpoint"""
        success, status_code, data = self.test_trpc_endpoint("classes.getAll")
        
        if success:
            classes = data.get("result", {}).get("data", [])
            self.log_test("Classes List", True, f"Found {len(classes)} classes")
        else:
            self.log_test("Classes List", False, f"Status: {status_code}")

    def test_subjects_list(self):
        """Test subjects list endpoint"""
        success, status_code, data = self.test_trpc_endpoint("subjects.getAll")
        
        if success:
            subjects = data.get("result", {}).get("data", [])
            self.log_test("Subjects List", True, f"Found {len(subjects)} subjects")
        else:
            self.log_test("Subjects List", False, f"Status: {status_code}")

    def test_notices_list(self):
        """Test notices list endpoint"""
        success, status_code, data = self.test_trpc_endpoint("notices.getAll")
        
        if success:
            notices = data.get("result", {}).get("data", [])
            self.log_test("Notices List", True, f"Found {len(notices)} notices")
        else:
            self.log_test("Notices List", False, f"Status: {status_code}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting School ERP Backend Tests")
        print("=" * 50)
        
        # Basic connectivity
        if not self.test_basic_connectivity():
            print("❌ Cannot connect to frontend, stopping tests")
            return False
        
        # Authentication tests
        if not self.test_auth_login():
            print("❌ Authentication failed, stopping protected endpoint tests")
            return False
        
        # Protected endpoint tests
        self.test_dashboard_stats()
        self.test_users_list()
        self.test_students_list()
        self.test_classes_list()
        self.test_subjects_list()
        self.test_notices_list()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    """Main test runner"""
    tester = SchoolERPTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())