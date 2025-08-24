#!/usr/bin/env python3
"""
AlertEye Backend API Testing Suite
Tests all backend API endpoints for the AlertEye emergency alert system
"""

import requests
import json
import time
from datetime import datetime
import uuid

# Configuration
BASE_URL = "https://alerteye.preview.emergentagent.com/api"
TIMEOUT = 30

class AlertEyeAPITester:
    def __init__(self):
        self.session = requests.Session()
        self.session.timeout = TIMEOUT
        self.test_results = []
        self.created_resources = {
            'users': [],
            'friends': [],
            'alerts': []
        }
        
    def log_test(self, test_name, success, details="", response_data=None):
        """Log test results"""
        result = {
            'test': test_name,
            'success': success,
            'details': details,
            'timestamp': datetime.now().isoformat()
        }
        if response_data:
            result['response'] = response_data
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if details:
            print(f"   Details: {details}")
        if not success and response_data:
            print(f"   Response: {response_data}")
        print()

    def test_api_health(self):
        """Test basic API connectivity"""
        try:
            response = self.session.get(f"{BASE_URL}/")
            if response.status_code == 200:
                data = response.json()
                self.log_test("API Health Check", True, f"API version: {data.get('version', 'unknown')}")
                return True
            else:
                self.log_test("API Health Check", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("API Health Check", False, f"Connection error: {str(e)}")
            return False

    def test_user_creation(self):
        """Test user creation endpoint"""
        test_user = {
            "name": "Sarah Johnson",
            "email": f"sarah.johnson.{int(time.time())}@alerteye.com",
            "phone": "+1-555-0123",
            "password": "SecurePass123!"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/users", json=test_user)
            if response.status_code == 200:
                user_data = response.json()
                self.created_resources['users'].append(user_data['id'])
                self.log_test("User Creation", True, f"Created user: {user_data['name']} (ID: {user_data['id']})")
                return user_data['id']
            else:
                self.log_test("User Creation", False, f"Status code: {response.status_code}", response.text)
                return None
        except Exception as e:
            self.log_test("User Creation", False, f"Error: {str(e)}")
            return None

    def test_user_retrieval(self, user_id):
        """Test user retrieval endpoint"""
        if not user_id:
            self.log_test("User Retrieval", False, "No user ID provided")
            return False
            
        try:
            response = self.session.get(f"{BASE_URL}/users/{user_id}")
            if response.status_code == 200:
                user_data = response.json()
                self.log_test("User Retrieval", True, f"Retrieved user: {user_data['name']}")
                return True
            elif response.status_code == 404:
                self.log_test("User Retrieval", False, "User not found", response.text)
                return False
            else:
                self.log_test("User Retrieval", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("User Retrieval", False, f"Error: {str(e)}")
            return False

    def test_friend_creation(self, user_id):
        """Test adding emergency contact"""
        if not user_id:
            self.log_test("Friend Creation", False, "No user ID provided")
            return None
            
        test_friend = {
            "name": "Michael Chen",
            "phone": "+1-555-0456",
            "email": "michael.chen@example.com",
            "userId": user_id
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/friends", json=test_friend)
            if response.status_code == 200:
                friend_data = response.json()
                self.created_resources['friends'].append(friend_data['id'])
                self.log_test("Friend Creation", True, f"Added friend: {friend_data['name']} (ID: {friend_data['id']})")
                return friend_data['id']
            else:
                self.log_test("Friend Creation", False, f"Status code: {response.status_code}", response.text)
                return None
        except Exception as e:
            self.log_test("Friend Creation", False, f"Error: {str(e)}")
            return None

    def test_friends_retrieval(self, user_id):
        """Test retrieving user's emergency contacts"""
        if not user_id:
            self.log_test("Friends Retrieval", False, "No user ID provided")
            return False
            
        try:
            response = self.session.get(f"{BASE_URL}/friends/{user_id}")
            if response.status_code == 200:
                friends_data = response.json()
                self.log_test("Friends Retrieval", True, f"Retrieved {len(friends_data)} friends")
                return True
            else:
                self.log_test("Friends Retrieval", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Friends Retrieval", False, f"Error: {str(e)}")
            return False

    def test_emergency_alert_creation(self, user_id):
        """Test emergency alert creation"""
        if not user_id:
            self.log_test("Emergency Alert Creation", False, "No user ID provided")
            return None
            
        test_alert = {
            "userId": user_id,
            "location": {
                "latitude": 37.7749,
                "longitude": -122.4194,
                "accuracy": 10,
                "timestamp": int(time.time() * 1000)
            },
            "silentMode": False,
            "alertType": "panic"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/emergency/alert", json=test_alert)
            if response.status_code == 200:
                alert_data = response.json()
                self.created_resources['alerts'].append(alert_data['id'])
                self.log_test("Emergency Alert Creation", True, 
                            f"Created alert: {alert_data['id']} (Type: {alert_data['alertType']}, Response time: {alert_data.get('estimatedResponseTime', 'N/A')}s)")
                return alert_data['id']
            else:
                self.log_test("Emergency Alert Creation", False, f"Status code: {response.status_code}", response.text)
                return None
        except Exception as e:
            self.log_test("Emergency Alert Creation", False, f"Error: {str(e)}")
            return None

    def test_alert_status_retrieval(self, alert_id):
        """Test retrieving alert status"""
        if not alert_id:
            self.log_test("Alert Status Retrieval", False, "No alert ID provided")
            return False
            
        try:
            response = self.session.get(f"{BASE_URL}/emergency/alert/{alert_id}")
            if response.status_code == 200:
                alert_data = response.json()
                self.log_test("Alert Status Retrieval", True, f"Alert status: {alert_data['status']}")
                return True
            elif response.status_code == 404:
                self.log_test("Alert Status Retrieval", False, "Alert not found", response.text)
                return False
            else:
                self.log_test("Alert Status Retrieval", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Alert Status Retrieval", False, f"Error: {str(e)}")
            return False

    def test_alert_cancellation(self, alert_id):
        """Test alert cancellation"""
        if not alert_id:
            self.log_test("Alert Cancellation", False, "No alert ID provided")
            return False
            
        try:
            response = self.session.put(f"{BASE_URL}/emergency/alert/{alert_id}/cancel")
            if response.status_code == 200:
                result = response.json()
                self.log_test("Alert Cancellation", True, result.get('message', 'Alert cancelled'))
                return True
            elif response.status_code == 404:
                self.log_test("Alert Cancellation", False, "Alert not found", response.text)
                return False
            else:
                self.log_test("Alert Cancellation", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Alert Cancellation", False, f"Error: {str(e)}")
            return False

    def test_emergency_history(self, user_id):
        """Test retrieving emergency history"""
        if not user_id:
            self.log_test("Emergency History", False, "No user ID provided")
            return False
            
        try:
            response = self.session.get(f"{BASE_URL}/emergency/history/{user_id}")
            if response.status_code == 200:
                history_data = response.json()
                self.log_test("Emergency History", True, f"Retrieved {len(history_data)} alerts from history")
                return True
            else:
                self.log_test("Emergency History", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Emergency History", False, f"Error: {str(e)}")
            return False

    def test_location_sharing(self, friend_id):
        """Test location sharing with friend"""
        if not friend_id:
            self.log_test("Location Sharing", False, "No friend ID provided")
            return False
            
        location_data = {
            "latitude": 37.7849,
            "longitude": -122.4094,
            "accuracy": 5,
            "timestamp": int(time.time() * 1000)
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/friends/{friend_id}/share-location", json=location_data)
            if response.status_code == 200:
                result = response.json()
                self.log_test("Location Sharing", True, result.get('message', 'Location shared'))
                return True
            elif response.status_code == 404:
                self.log_test("Location Sharing", False, "Friend not found", response.text)
                return False
            else:
                self.log_test("Location Sharing", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Location Sharing", False, f"Error: {str(e)}")
            return False

    def test_friend_removal(self, friend_id):
        """Test removing emergency contact"""
        if not friend_id:
            self.log_test("Friend Removal", False, "No friend ID provided")
            return False
            
        try:
            response = self.session.delete(f"{BASE_URL}/friends/{friend_id}")
            if response.status_code == 200:
                result = response.json()
                self.log_test("Friend Removal", True, result.get('message', 'Friend removed'))
                return True
            elif response.status_code == 404:
                self.log_test("Friend Removal", False, "Friend not found", response.text)
                return False
            else:
                self.log_test("Friend Removal", False, f"Status code: {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Friend Removal", False, f"Error: {str(e)}")
            return False

    def test_violence_detection(self):
        """Test violence detection endpoint"""
        location_data = {
            "latitude": 37.7649,
            "longitude": -122.4294,
            "accuracy": 8,
            "timestamp": int(time.time() * 1000)
        }
        
        params = {
            "confidence": 0.85,
            "video_data": "base64_encoded_video_frame"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/violence/detect", json=location_data, params=params)
            if response.status_code == 200:
                result = response.json()
                self.created_resources['alerts'].append(result['alertId'])
                self.log_test("Violence Detection", True, 
                            f"Violence alert created: {result['alertId']} (Confidence: {result['confidence']:.1%}, Response time: {result['estimatedResponseTime']}s)")
                return result['alertId']
            else:
                self.log_test("Violence Detection", False, f"Status code: {response.status_code}", response.text)
                return None
        except Exception as e:
            self.log_test("Violence Detection", False, f"Error: {str(e)}")
            return None

    def run_comprehensive_test(self):
        """Run all tests in sequence"""
        print("🚨 AlertEye Backend API Testing Suite")
        print("=" * 50)
        print()
        
        # Test API connectivity first
        if not self.test_api_health():
            print("❌ API is not accessible. Stopping tests.")
            return False
        
        # Test user management
        user_id = self.test_user_creation()
        self.test_user_retrieval(user_id)
        
        # Test friends management
        friend_id = self.test_friend_creation(user_id)
        self.test_friends_retrieval(user_id)
        self.test_location_sharing(friend_id)
        
        # Test emergency alerts
        alert_id = self.test_emergency_alert_creation(user_id)
        self.test_alert_status_retrieval(alert_id)
        self.test_emergency_history(user_id)
        self.test_alert_cancellation(alert_id)
        
        # Test violence detection
        violence_alert_id = self.test_violence_detection()
        
        # Test friend removal (at the end)
        self.test_friend_removal(friend_id)
        
        # Print summary
        self.print_summary()
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        if total - passed > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  - {result['test']}: {result['details']}")
        
        print("\n🎯 CORE FUNCTIONALITY STATUS:")
        
        # Check core features
        core_tests = {
            'User Management': ['User Creation', 'User Retrieval'],
            'Emergency Alerts': ['Emergency Alert Creation', 'Alert Status Retrieval', 'Emergency History'],
            'Friends Management': ['Friend Creation', 'Friends Retrieval'],
            'Violence Detection': ['Violence Detection']
        }
        
        for feature, tests in core_tests.items():
            feature_results = [r for r in self.test_results if r['test'] in tests]
            feature_passed = sum(1 for r in feature_results if r['success'])
            feature_total = len(feature_results)
            
            if feature_total > 0:
                status = "✅" if feature_passed == feature_total else "❌"
                print(f"  {status} {feature}: {feature_passed}/{feature_total}")

if __name__ == "__main__":
    tester = AlertEyeAPITester()
    tester.run_comprehensive_test()