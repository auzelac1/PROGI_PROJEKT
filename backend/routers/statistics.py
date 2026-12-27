from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, PositiveInt, NonNegativeInt
from repositories.users import provjeri_ulogu
from repositories.statistics import get_statistics_data
from datetime import date, timedelta
from decimal import Decimal


router = APIRouter(prefix="/api/statistics", dependencies=[Depends(provjeri_ulogu("voditelj"))])

class Summary(BaseModel):
    reservations: NonNegativeInt
    revenue: Decimal
    avg_occupancy: float | None
    cancelled: NonNegativeInt

class MonthInfo(BaseModel):
    month: date
    reservations: NonNegativeInt
    cancelled: NonNegativeInt
    revenue: Decimal

class BoatOccupancy(BaseModel):
    boat_id: PositiveInt
    boat_name: str
    active: bool #za oznaku	
    port_name: str	
    rented_days: NonNegativeInt	
    days_available: NonNegativeInt	
    occupancy: float | None
    revenue: Decimal

class CategoryStatistics(BaseModel):
    category_name: str 
    reservations: NonNegativeInt
    rented_days: NonNegativeInt
    revenue: Decimal

class ServiceStatistics(BaseModel):
    service_id: PositiveInt
    service_name: str
    reservations: NonNegativeInt
    reservation_share: float | None

class Statistics(BaseModel):
    summary: Summary
    months: list[MonthInfo]
    fleet_occupancy: list[BoatOccupancy]
    cat_stat: list[CategoryStatistics]
    services_stat: list[ServiceStatistics]

def convert_to_months(d):
    return d.year * 12 + d.month

def calculate_summary(months, fleet_occupancy):

    reservations = 0
    revenue = 0
    cancelled = 0
    for month in months:
        reservations += month["reservations"]
        revenue += month["revenue"]
        cancelled += month["cancelled"]

    days_rented = 0
    days_available = 0
    for boat in fleet_occupancy:
        days_rented += boat["rented_days"]
        days_available += boat["days_available"]

    if days_available > 0:
        avg_occupancy = days_rented / days_available
    else: # 0
        avg_occupancy = None

    return Summary(reservations=reservations, cancelled=cancelled, 
                   avg_occupancy=avg_occupancy, revenue = revenue)



@router.get("", response_model=Statistics)
def get_statistics(date_from: date, date_to: date):

    if date_from.day != 1:
        raise HTTPException(400, "Datum nije 1. u mjesecu.")
    if (date_to + timedelta(1)).day != 1: #nije zadnji dan mjeseca
        raise HTTPException(400, "Datum nije zadnji u mjesecu.")
    if date_from > date_to:
        raise HTTPException(400, "Početni mjesec ne smije biti nakon završnog.")
    if convert_to_months(date_to) - convert_to_months(date_from) > 23: #prikaz max. 24 mjeseca (uključno)
        raise HTTPException(400, "Prikazuje se najviše 24 mjeseca.")
    if convert_to_months(date_to) - convert_to_months(date.today()) > 12: #max. 12 mj. unaprijed (razlika)
        raise HTTPException(400, "Prikazuje se najviše 12 mjeseci unaprijed.")

    months, fleet_occupancy, cat_stat, services_stat = get_statistics_data(date_from, date_to)
    summary = calculate_summary(months, fleet_occupancy)

    return Statistics(summary=summary, months=months, fleet_occupancy=fleet_occupancy, 
                    cat_stat=cat_stat, services_stat=services_stat)