from db import get_connection

def get_monthly(date_from, date_to, conn):
    raise NotImplementedError          # antonija

def get_boat_stats(date_from, date_to, conn):
    raise NotImplementedError          # antonija

def get_cat_stat(date_from, date_to, conn):
    raise NotImplementedError          # nikolina

def get_services_stat(date_from, date_to, conn):
    raise NotImplementedError          # nikolina

def get_statistics_data(date_from, date_to):
    with get_connection() as conn:
        return (
            get_monthly(date_from, date_to, conn),
            get_boat_stats(date_from, date_to, conn),
            get_cat_stat(date_from, date_to, conn),
            get_services_stat(date_from, date_to, conn),
        )