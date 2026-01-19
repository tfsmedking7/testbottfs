#!/usr/bin/env python3
"""
Backend API Testing for TOUZANI ELITE ACADEMY Management System
Tests all major API endpoints including authentication, CRUD operations, and PDF generation.
"""

import requests
import sys
import json
from datetime import datetime, timedelta
import time

class TouzaniEliteAPITester:
    def __init__(self, base_url="https://touzani-elite.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_entities = {
            'clubs': [],
            'teams': [],
            'players': [],
            'payments': [],
            'matches': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {method} {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    headers.pop('Content-Type', None)  # Let requests set it for multipart
                    response = requests.post(url, data=data, files=files, headers=headers, timeout=30)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_authentication(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("🔐 TESTING AUTHENTICATION")
        print("="*50)
        
        # Test login with default admin credentials
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@touzanielite.ma", "password": "admin123"}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            print(f"   User ID: {self.user_id}")
            print(f"   User Role: {response['user']['role']}")
            
            # Test get current user
            self.run_test("Get Current User", "GET", "auth/me", 200)
            return True
        else:
            print("❌ Authentication failed - cannot proceed with other tests")
            return False

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n" + "="*50)
        print("📊 TESTING DASHBOARD STATS")
        print("="*50)
        
        success, stats = self.run_test("Dashboard Stats", "GET", "dashboard/stats", 200)
        if success:
            print(f"   Total Players: {stats.get('total_players', 0)}")
            print(f"   Total Teams: {stats.get('total_teams', 0)}")
            print(f"   Upcoming Matches: {stats.get('total_matches_upcoming', 0)}")
            print(f"   Payments This Month: {stats.get('total_payments_this_month', 0)} MAD")
            print(f"   Unpaid Count: {stats.get('unpaid_count', 0)}")
        return success

    def test_clubs_management(self):
        """Test clubs CRUD operations"""
        print("\n" + "="*50)
        print("🏢 TESTING CLUBS MANAGEMENT")
        print("="*50)
        
        # Create club
        club_data = {
            "name": "Test Club FC",
            "city": "Tangier",
            "country": "Maroc",
            "description": "Test club for API testing"
        }
        
        success, club = self.run_test("Create Club", "POST", "clubs", 200, data=club_data)
        if success and 'id' in club:
            club_id = club['id']
            self.created_entities['clubs'].append(club_id)
            print(f"   Created club ID: {club_id}")
            
            # Get clubs list
            self.run_test("Get Clubs List", "GET", "clubs", 200)
            
            # Get specific club
            self.run_test("Get Club by ID", "GET", f"clubs/{club_id}", 200)
            
            # Update club
            updated_data = {**club_data, "description": "Updated test club"}
            self.run_test("Update Club", "PUT", f"clubs/{club_id}", 200, data=updated_data)
            
            return club_id
        return None

    def test_teams_management(self, club_id):
        """Test teams CRUD operations"""
        print("\n" + "="*50)
        print("⚽ TESTING TEAMS MANAGEMENT")
        print("="*50)
        
        if not club_id:
            print("❌ Skipping teams test - no club available")
            return None
            
        # Create team
        team_data = {
            "name": "Test Team U12",
            "category": "U12",
            "club_id": club_id,
            "season": "2024-2025"
        }
        
        success, team = self.run_test("Create Team", "POST", "teams", 200, data=team_data)
        if success and 'id' in team:
            team_id = team['id']
            self.created_entities['teams'].append(team_id)
            print(f"   Created team ID: {team_id}")
            
            # Get teams list
            self.run_test("Get Teams List", "GET", "teams", 200)
            
            # Get teams by club
            self.run_test("Get Teams by Club", "GET", f"teams?club_id={club_id}", 200)
            
            # Get specific team
            self.run_test("Get Team by ID", "GET", f"teams/{team_id}", 200)
            
            return team_id
        return None

    def test_players_management(self, team_id):
        """Test players CRUD operations including duplicate check"""
        print("\n" + "="*50)
        print("👥 TESTING PLAYERS MANAGEMENT")
        print("="*50)
        
        # Create player
        player_data = {
            "first_name": "Ahmed",
            "last_name": "Touzani",
            "birth_date": "2012-05-15",
            "birth_place": "Tangier",
            "parent_name": "Mohamed Touzani",
            "parent_phone": "+212 6 12 34 56 78",
            "parent_email": "mohamed.touzani@example.com",
            "team_id": team_id if team_id else "",
            "position": "Attaquant",
            "jersey_number": 10
        }
        
        success, player = self.run_test("Create Player", "POST", "players", 200, data=player_data)
        if success and 'id' in player:
            player_id = player['id']
            self.created_entities['players'].append(player_id)
            print(f"   Created player ID: {player_id}")
            
            # Test duplicate check
            self.run_test("Create Duplicate Player (should fail)", "POST", "players", 400, data=player_data)
            
            # Get players list
            self.run_test("Get Players List", "GET", "players", 200)
            
            # Search players
            self.run_test("Search Players", "GET", "players?search=Ahmed", 200)
            
            # Get specific player
            self.run_test("Get Player by ID", "GET", f"players/{player_id}", 200)
            
            # Update player
            updated_data = {**player_data, "position": "Milieu"}
            self.run_test("Update Player", "PUT", f"players/{player_id}", 200, data=updated_data)
            
            return player_id
        return None

    def test_matches_management(self, team_id):
        """Test matches CRUD operations"""
        print("\n" + "="*50)
        print("🏆 TESTING MATCHES MANAGEMENT")
        print("="*50)
        
        if not team_id:
            print("❌ Skipping matches test - no team available")
            return None
            
        # Create match
        match_date = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d")
        match_data = {
            "title": "Test Match vs Rival FC",
            "team_id": team_id,
            "opponent": "Rival FC",
            "match_date": match_date,
            "match_time": "15:00",
            "location": "Stade Municipal Tangier",
            "match_type": "friendly",
            "home_away": "home"
        }
        
        success, match = self.run_test("Create Match", "POST", "matches", 200, data=match_data)
        if success and 'id' in match:
            match_id = match['id']
            self.created_entities['matches'].append(match_id)
            print(f"   Created match ID: {match_id}")
            
            # Get matches list
            self.run_test("Get Matches List", "GET", "matches", 200)
            
            # Get matches by team
            self.run_test("Get Matches by Team", "GET", f"matches?team_id={team_id}", 200)
            
            # Get specific match
            self.run_test("Get Match by ID", "GET", f"matches/{match_id}", 200)
            
            return match_id
        return None

    def test_payments_and_pdf(self, player_id):
        """Test payments CRUD operations and PDF generation"""
        print("\n" + "="*50)
        print("💰 TESTING PAYMENTS & PDF GENERATION")
        print("="*50)
        
        if not player_id:
            print("❌ Skipping payments test - no player available")
            return None
            
        # Create payment
        payment_data = {
            "player_id": player_id,
            "amount": 250.00,
            "payment_date": datetime.now().strftime("%Y-%m-%d"),
            "payment_method": "cash",
            "month": datetime.now().strftime("%Y-%m"),
            "season": "2024-2025",
            "notes": "Test payment for API testing",
            "created_by": self.user_id
        }
        
        success, payment = self.run_test("Create Payment", "POST", "payments", 200, data=payment_data)
        if success and 'id' in payment:
            payment_id = payment['id']
            self.created_entities['payments'].append(payment_id)
            print(f"   Created payment ID: {payment_id}")
            print(f"   Invoice Number: {payment.get('invoice_number', 'N/A')}")
            
            # Get payments list
            self.run_test("Get Payments List", "GET", "payments", 200)
            
            # Test PDF invoice generation
            print(f"\n🧾 Testing PDF Invoice Generation...")
            url = f"{self.base_url}/payments/{payment_id}/invoice"
            headers = {'Authorization': f'Bearer {self.token}'}
            
            try:
                response = requests.get(url, headers=headers, timeout=30)
                if response.status_code == 200:
                    if response.headers.get('content-type') == 'application/pdf':
                        print(f"✅ PDF Invoice Generated - Size: {len(response.content)} bytes")
                        self.tests_passed += 1
                    else:
                        print(f"❌ PDF Invoice Failed - Wrong content type: {response.headers.get('content-type')}")
                else:
                    print(f"❌ PDF Invoice Failed - Status: {response.status_code}")
                self.tests_run += 1
            except Exception as e:
                print(f"❌ PDF Invoice Failed - Error: {str(e)}")
                self.tests_run += 1
            
            return payment_id
        return None

    def test_settings_management(self):
        """Test settings management (super_admin only)"""
        print("\n" + "="*50)
        print("⚙️ TESTING SETTINGS MANAGEMENT")
        print("="*50)
        
        # Get current settings
        success, settings = self.run_test("Get Academy Settings", "GET", "settings/academy", 200)
        if success:
            print(f"   Academy Name: {settings.get('academy_name', 'N/A')}")
            print(f"   City: {settings.get('city', 'N/A')}")
            print(f"   Currency: {settings.get('currency', 'N/A')}")
            
            # Update settings
            updated_settings = {
                "academy_name": "TOUZANI ELITE ACADEMY - TEST",
                "address": "Test Address, Tangier",
                "city": "Tangier",
                "country": "Morocco",
                "phone": "+212 XXX XXXXXX",
                "email": "test@touzanielite.ma",
                "currency": "MAD",
                "default_language": "fr"
            }
            
            self.run_test("Update Academy Settings", "POST", "settings/academy", 200, data=updated_settings)
        
        return success

    def test_audit_logs(self):
        """Test audit logs access"""
        print("\n" + "="*50)
        print("📋 TESTING AUDIT LOGS")
        print("="*50)
        
        success, logs = self.run_test("Get Audit Logs", "GET", "audit-logs?limit=10", 200)
        if success and isinstance(logs, list):
            print(f"   Found {len(logs)} audit log entries")
            if logs:
                latest_log = logs[0]
                print(f"   Latest action: {latest_log.get('action')} on {latest_log.get('entity_type')}")
        return success

    def cleanup_test_data(self):
        """Clean up created test data"""
        print("\n" + "="*50)
        print("🧹 CLEANING UP TEST DATA")
        print("="*50)
        
        cleanup_count = 0
        
        # Delete in reverse order of dependencies
        for payment_id in self.created_entities['payments']:
            success, _ = self.run_test(f"Delete Payment {payment_id}", "DELETE", f"payments/{payment_id}", 200)
            if success:
                cleanup_count += 1
                
        for match_id in self.created_entities['matches']:
            success, _ = self.run_test(f"Delete Match {match_id}", "DELETE", f"matches/{match_id}", 200)
            if success:
                cleanup_count += 1
                
        for player_id in self.created_entities['players']:
            success, _ = self.run_test(f"Delete Player {player_id}", "DELETE", f"players/{player_id}", 200)
            if success:
                cleanup_count += 1
                
        for team_id in self.created_entities['teams']:
            success, _ = self.run_test(f"Delete Team {team_id}", "DELETE", f"teams/{team_id}", 200)
            if success:
                cleanup_count += 1
                
        for club_id in self.created_entities['clubs']:
            success, _ = self.run_test(f"Delete Club {club_id}", "DELETE", f"clubs/{club_id}", 200)
            if success:
                cleanup_count += 1
        
        print(f"   Cleaned up {cleanup_count} test entities")

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting TOUZANI ELITE ACADEMY API Tests")
        print(f"Backend URL: {self.base_url}")
        print(f"Test started at: {datetime.now().isoformat()}")
        
        # Test authentication first
        if not self.test_authentication():
            return False
            
        # Test dashboard stats
        self.test_dashboard_stats()
        
        # Test CRUD operations
        club_id = self.test_clubs_management()
        team_id = self.test_teams_management(club_id)
        player_id = self.test_players_management(team_id)
        match_id = self.test_matches_management(team_id)
        payment_id = self.test_payments_and_pdf(player_id)
        
        # Test settings and audit logs
        self.test_settings_management()
        self.test_audit_logs()
        
        # Clean up test data
        self.cleanup_test_data()
        
        # Print final results
        print("\n" + "="*60)
        print("📊 FINAL TEST RESULTS")
        print("="*60)
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️ Some tests failed!")
            return False

def main():
    tester = TouzaniEliteAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())