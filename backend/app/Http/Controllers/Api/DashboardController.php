<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DashboardController extends Controller
{
    /**
     * Get revenue data for dashboard charts and breakdown
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getRevenueData(Request $request)
    {
        $period = $request->input('period', 7); // days: 7, 30, or 365
        $userId = auth()->id();
        
        $now = Carbon::now();
        $startDate = $now->copy()->subDays($period);
        $previousStartDate = $startDate->copy()->subDays($period);
        
        // Get current period bookings
        $currentBookings = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$startDate, $now])
            ->get();
        
        // Get previous period bookings for comparison
        $previousBookings = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$previousStartDate, $startDate])
            ->get();
        
        // Calculate current period totals
        $currentTotal = $currentBookings->sum(function($booking) {
            return $booking->actual_income;
        });
        
        $currentBreakdown = [
            'rental_fee' => $currentBookings->sum('rental_fee'),
            'commission' => $currentBookings->whereNotNull('commission')->sum('commission'),
            'reservation_fee' => $currentBookings->sum('reservation_fee'),
            'carwash_fee' => $currentBookings->sum('carwash_fee'),
            'additional_charges' => $currentBookings->sum('additional_charges'),
            'discount' => $currentBookings->sum('discount'),
        ];
        
        // Calculate previous period total
        $previousTotal = $previousBookings->sum(function($booking) {
            return $booking->actual_income;
        });
        
        // Calculate percentage change
        $comparisonPercentage = 0;
        if ($previousTotal > 0) {
            $comparisonPercentage = (($currentTotal - $previousTotal) / $previousTotal) * 100;
        }
        
        // Generate data points for chart
        $chartData = $this->generateChartData($currentBookings, $period, $startDate, $now);
        
        return response()->json([
            'current_period' => [
                'total' => $currentTotal,
                'breakdown' => $currentBreakdown,
                'chart_data' => $chartData,
            ],
            'previous_period' => [
                'total' => $previousTotal,
            ],
            'comparison_percentage' => round($comparisonPercentage, 2),
            'period_days' => $period,
        ]);
    }
    
    /**
     * Generate chart data points based on period
     * 
     * @param \Illuminate\Database\Eloquent\Collection $bookings
     * @param int $period
     * @param Carbon $startDate
     * @param Carbon $endDate
     * @return array
     */
    private function generateChartData($bookings, $period, $startDate, $endDate)
    {
        $dates = [];
        $revenues = [];
        
        if ($period <= 30) {
            // Daily data points for 7 and 30 days
            $currentDate = $startDate->copy();
            while ($currentDate <= $endDate) {
                $dateStr = $currentDate->format('Y-m-d');
                $dayRevenue = $bookings->filter(function($booking) use ($dateStr) {
                    return Carbon::parse($booking->scheduled_return)->format('Y-m-d') === $dateStr;
                })->sum(function($booking) {
                    return $booking->actual_income;
                });
                
                $dates[] = $currentDate->format('M d');
                $revenues[] = $dayRevenue;
                
                $currentDate->addDay();
            }
        } else {
            // Monthly data points for 365 days (12 months)
            for ($i = 11; $i >= 0; $i--) {
                $monthStart = $endDate->copy()->subMonths($i)->startOfMonth();
                $monthEnd = $monthStart->copy()->endOfMonth();
                
                $monthRevenue = $bookings->filter(function($booking) use ($monthStart, $monthEnd) {
                    $returnDate = Carbon::parse($booking->scheduled_return);
                    return $returnDate->between($monthStart, $monthEnd);
                })->sum(function($booking) {
                    return $booking->actual_income;
                });
                
                $dates[] = $monthStart->format('M Y');
                $revenues[] = $monthRevenue;
            }
        }
        
        return [
            'labels' => $dates,
            'values' => $revenues,
        ];
    }
    
    /**
     * Get enhanced statistics for dashboard cards
     * 
     * @return \Illuminate\Http\JsonResponse
     */
    public function getEnhancedStats()
    {
        $userId = auth()->id();
        $now = Carbon::now();
        
        // Vehicle stats
        $totalVehicles = Vehicle::where('user_id', $userId)->count();
        $availableVehicles = Vehicle::where('user_id', $userId)
            ->where('status', 'available')
            ->count();
        $maintenanceVehicles = Vehicle::where('user_id', $userId)
            ->where('status', 'maintenance')
            ->count();
        $availablePercentage = $totalVehicles > 0 
            ? round(($availableVehicles / $totalVehicles) * 100) 
            : 0;
        
        // Booking stats
        $activeBookings = Booking::where('user_id', $userId)
            ->whereIn('status', ['scheduled', 'ongoing'])
            ->get();
        $ongoingCount = $activeBookings->where('status', 'ongoing')->count();
        $scheduledCount = $activeBookings->where('status', 'scheduled')->count();
        
        // Revenue stats - Today
        $todayStart = $now->copy()->startOfDay();
        $todayEnd = $now->copy()->endOfDay();
        $todayRevenue = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$todayStart, $todayEnd])
            ->get()
            ->sum(function($booking) {
                return $booking->actual_income;
            });
        
        // Revenue stats - Yesterday for comparison
        $yesterdayStart = $now->copy()->subDay()->startOfDay();
        $yesterdayEnd = $now->copy()->subDay()->endOfDay();
        $yesterdayRevenue = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$yesterdayStart, $yesterdayEnd])
            ->get()
            ->sum(function($booking) {
                return $booking->actual_income;
            });
        
        $todayVsYesterday = 0;
        if ($yesterdayRevenue > 0) {
            $todayVsYesterday = (($todayRevenue - $yesterdayRevenue) / $yesterdayRevenue) * 100;
        }
        
        // Revenue stats - This Month
        $monthStart = $now->copy()->startOfMonth();
        $monthEnd = $now->copy()->endOfMonth();
        $monthBookings = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$monthStart, $monthEnd])
            ->get();
        
        $monthRevenue = $monthBookings->sum(function($booking) {
            return $booking->actual_income;
        });
        
        // Calculate commission breakdown
        $commissionIncome = $monthBookings->whereNotNull('commission')->sum('commission');
        $regularIncome = $monthBookings->whereNull('commission')->sum('rental_fee');
        
        // Last month for comparison
        $lastMonthStart = $now->copy()->subMonth()->startOfMonth();
        $lastMonthEnd = $now->copy()->subMonth()->endOfMonth();
        $lastMonthRevenue = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$lastMonthStart, $lastMonthEnd])
            ->get()
            ->sum(function($booking) {
                return $booking->actual_income;
            });
        
        $monthVsLastMonth = 0;
        if ($lastMonthRevenue > 0) {
            $monthVsLastMonth = (($monthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100;
        }
        
        // Set a goal from user settings (default: 100k per month)
        $user = auth()->user();
        $monthlyGoal = $user->monthly_goal ?? 100000;
        $goalProgress = $monthlyGoal > 0 ? min(round(($monthRevenue / $monthlyGoal) * 100), 100) : 0;
        
        // Customer stats
        $totalCustomers = Customer::where('user_id', $userId)->count();
        $newCustomersThisMonth = Customer::where('user_id', $userId)
            ->whereBetween('created_at', [$monthStart, $monthEnd])
            ->count();
        
        // Completed bookings this month
        $completedThisMonth = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$monthStart, $monthEnd])
            ->count();
        
        $completedLastMonth = Booking::where('user_id', $userId)
            ->where('status', 'completed')
            ->whereBetween('scheduled_return', [$lastMonthStart, $lastMonthEnd])
            ->count();
        
        return response()->json([
            'vehicles' => [
                'total' => $totalVehicles,
                'available' => $availableVehicles,
                'available_percentage' => $availablePercentage,
                'maintenance' => $maintenanceVehicles,
            ],
            'bookings' => [
                'active_total' => $activeBookings->count(),
                'ongoing' => $ongoingCount,
                'scheduled' => $scheduledCount,
                'completed_this_month' => $completedThisMonth,
                'completed_last_month' => $completedLastMonth,
            ],
            'revenue' => [
                'today' => $todayRevenue,
                'today_vs_yesterday' => round($todayVsYesterday, 2),
                'month' => $monthRevenue,
                'month_commission' => $commissionIncome,
                'month_regular' => $regularIncome,
                'month_vs_last_month' => round($monthVsLastMonth, 2),
                'monthly_goal' => $monthlyGoal,
                'goal_progress' => $goalProgress,
            ],
            'customers' => [
                'total' => $totalCustomers,
                'new_this_month' => $newCustomersThisMonth,
            ],
        ]);
    }

    /**
     * Update user's monthly goal
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function updateMonthlyGoal(Request $request)
    {
        $request->validate([
            'monthly_goal' => 'required|numeric|min:0|max:99999999.99'
        ]);

        $user = auth()->user();
        $user->monthly_goal = $request->monthly_goal;
        $user->save();

        return response()->json([
            'message' => 'Monthly goal updated successfully',
            'monthly_goal' => $user->monthly_goal
        ]);
    }

    /**
     * Get top vehicles by income
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function getTopVehicles(Request $request)
    {
        $period = $request->input('period', 30); // days: 7, 30, or 365
        $userId = auth()->id();
        $now = Carbon::now();
        $startDate = $now->copy()->subDays($period);
        
        // Get top vehicles by total income
        $topVehicles = DB::table('bookings')
            ->join('vehicles', 'bookings.vehicle_id', '=', 'vehicles.id')
            ->where('bookings.user_id', $userId)
            ->where('bookings.status', 'completed')
            ->whereBetween('bookings.scheduled_return', [$startDate, $now])
            ->select(
                'vehicles.id as vehicle_id',
                'vehicles.name as vehicle_name',
                DB::raw('COUNT(bookings.id) as total_bookings'),
                DB::raw('SUM(COALESCE(bookings.commission, bookings.rental_fee)) as total_income'),
                DB::raw('SUM(COALESCE(bookings.commission, 0)) as commission_income'),
                DB::raw('AVG(COALESCE(bookings.commission, bookings.rental_fee)) as average_per_booking')
            )
            ->groupBy('vehicles.id', 'vehicles.name')
            ->orderByDesc('total_income')
            ->limit(5)
            ->get();
        
        return response()->json($topVehicles);
    }
}
