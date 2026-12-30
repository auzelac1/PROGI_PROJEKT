import os

TEST_USER_PREFIX = "internal-test:"

def test_login_enabled(): 
    return ( 
        os.getenv("ENABLE_TEST_LOGIN", "false").strip().lower() == "true"
        and bool(os.getenv("TEST_LOGIN_PASSWORD", "").strip())
    )  