import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  Plus,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';

export function CalendarPage() {
  return (
    <div className="space-y-6">
      {/* Header & View Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Calendar
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            View scheduled appointments and available future slots across day, week, and month views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Prev / Today / Next */}
          <div className="inline-flex items-center bg-white border border-[#DCEDEC] rounded-xl p-1">
            <button
              type="button"
              className="p-1.5 rounded-lg text-[#075B5B] hover:bg-[#E8F6F5]"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="px-3 py-1 text-xs font-semibold text-[#17343D] hover:text-[#159A9A]"
            >
              Today
            </button>
            <button
              type="button"
              className="p-1.5 rounded-lg text-[#075B5B] hover:bg-[#E8F6F5]"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day / Week / Month Switcher */}
          <div className="inline-flex items-center bg-white border border-[#DCEDEC] rounded-xl p-1">
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#62777D] hover:text-[#075B5B]"
            >
              Day View
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-[#62777D] hover:text-[#075B5B]"
            >
              Week View
            </button>
            <button
              type="button"
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#159A9A] text-white"
            >
              Month View
            </button>
          </div>
        </div>
      </div>

      {/* Main Calendar Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left/Main Month Grid */}
        <div className="xl:col-span-8 hospital-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#DCEDEC]">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-[#DDF3F2] border border-[#C5E5E4] text-[#075B5B] flex items-center justify-center">
                <CalendarIcon className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#17343D]">December 2026</h2>
            </div>

            {/* Status Legend */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#62777D]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#16865D]" />
                Confirmed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D99A32]" />
                Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#159A9A]" />
                Rescheduled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D95C5C]" />
                Cancelled
              </span>
            </div>
          </div>

          <div className="overflow-x-auto -mx-5 px-5">
            <div className="min-w-[620px]">
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-2 mb-2">
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Sun</div>
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Mon</div>
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Tue</div>
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Wed</div>
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Thu</div>
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Fri</div>
                <div className="text-center text-xs font-semibold text-[#62777D] py-1.5">Sat</div>
              </div>

              {/* December 2026 Day Grid */}
              <div className="grid grid-cols-7 gap-2 tabular-nums">
                <div className="h-24 rounded-xl bg-[#F1FAF9]/60 border border-transparent" />
                <div className="h-24 rounded-xl bg-[#F1FAF9]/60 border border-transparent" />

                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">1</span>
                </div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">2</span>
                </div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">3</span>
                </div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">4</span>
                </div>

                {/* Selected Date: Dec 5 */}
                <div className="h-24 p-2 rounded-xl border bg-[#E8F6F5] border-[#159A9A] ring-1 ring-[#159A9A] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center bg-[#159A9A] text-white shrink-0">5</span>
                    <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">4 slots</span>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#E5F5EE] text-[#116445]">10:30 AM Eleanor</div>
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#E5F5EE] text-[#116445]">11:30 AM Aisha</div>
                    <p className="text-[10px] text-[#62777D] px-1">+2 more</p>
                  </div>
                </div>

                {/* Dec 6 */}
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D] shrink-0">6</span>
                    <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">3 slots</span>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#FDF4E3] text-[#9A6B16]">10:00 AM Nadia</div>
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#FDF4E3] text-[#9A6B16]">02:00 PM Marcus</div>
                    <p className="text-[10px] text-[#62777D] px-1">+1 more</p>
                  </div>
                </div>

                {/* Dec 7 */}
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D] shrink-0">7</span>
                    <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">2 slots</span>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#DDF3F2] text-[#075B5B]">09:30 AM Robert</div>
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#E5F5EE] text-[#116445]">11:00 AM Hannah</div>
                  </div>
                </div>

                {/* Dec 8 */}
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D] shrink-0">8</span>
                    <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">1 slot</span>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#FDF4E3] text-[#9A6B16]">10:00 AM Chris</div>
                  </div>
                </div>

                {/* Dec 9 */}
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D] shrink-0">9</span>
                    <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">1 slot</span>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#E5F5EE] text-[#116445]">01:00 PM Eleanor</div>
                  </div>
                </div>

                {/* Dec 10 */}
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1">
                    <span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D] shrink-0">10</span>
                    <span className="text-[10px] font-semibold text-[#075B5B] whitespace-nowrap">1 slot</span>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    <div className="text-[10px] font-medium px-1.5 py-0.5 rounded truncate bg-[#DDF3F2] text-[#075B5B]">03:00 PM Aisha</div>
                  </div>
                </div>

                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">11</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">12</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">13</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">14</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">15</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">16</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">17</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">18</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">19</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">20</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">21</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">22</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">23</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">24</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">25</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">26</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">27</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">28</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">29</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">30</span></div>
                <div className="h-24 p-2 rounded-xl border bg-white border-[#DCEDEC]"><span className="h-6 w-6 rounded-full text-xs font-semibold flex items-center justify-center text-[#17343D]">31</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Panel: Selected Date Slots & Details */}
        <div className="xl:col-span-4 hospital-card p-5 flex flex-col">
          <div className="pb-4 border-b border-[#DCEDEC] flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#159A9A]">
                Selected Date
              </p>
              <h3 className="text-base font-bold text-[#17343D] mt-0.5">
                Sat, December 5, 2026
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#DDF3F2] text-[#075B5B] text-xs font-semibold tabular-nums">
              4 Booked
            </span>
          </div>

          <div className="py-4 space-y-5 flex-1">
            {/* Booked Appointments */}
            <div>
              <p className="text-xs font-semibold text-[#075B5B] uppercase tracking-wider mb-2.5">
                Scheduled Appointments
              </p>
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#075B5B] tabular-nums">10:30 AM</span>
                    <StatusBadge status="Confirmed" variant="appointment" size="xs" />
                  </div>
                  <p className="text-sm font-semibold text-[#17343D]">Eleanor Vance</p>
                  <p className="text-xs text-[#62777D] flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-[#159A9A]" />
                    Dr. Priya Nair • Cardiology Checkup
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#075B5B] tabular-nums">11:30 AM</span>
                    <StatusBadge status="Confirmed" variant="appointment" size="xs" />
                  </div>
                  <p className="text-sm font-semibold text-[#17343D]">Aisha Patel</p>
                  <p className="text-xs text-[#62777D] flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-[#159A9A]" />
                    Dr. Rachel Thompson • Annual Health Screening
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#075B5B] tabular-nums">02:30 PM</span>
                    <StatusBadge status="Confirmed" variant="appointment" size="xs" />
                  </div>
                  <p className="text-sm font-semibold text-[#17343D]">Sophia Kim</p>
                  <p className="text-xs text-[#62777D] flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-[#159A9A]" />
                    Dr. Daniel Okafor • Pediatric Checkup
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#DCEDEC] bg-[#F1FAF9]/70 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#075B5B] tabular-nums">04:00 PM</span>
                    <StatusBadge status="Cancelled" variant="appointment" size="xs" />
                  </div>
                  <p className="text-sm font-semibold text-[#17343D]">Liam Henderson</p>
                  <p className="text-xs text-[#62777D] flex items-center gap-1.5">
                    <Stethoscope className="h-3.5 w-3.5 text-[#159A9A]" />
                    Dr. Arjun Mehta • Orthopedic Evaluation
                  </p>
                </div>
              </div>
            </div>

            {/* Available Future Slots */}
            <div>
              <p className="text-xs font-semibold text-[#075B5B] uppercase tracking-wider mb-2.5">
                Available Slots
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>09:00 AM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>09:30 AM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>10:00 AM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>11:00 AM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>01:00 PM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>02:00 PM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>03:00 PM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
                <button type="button" className="px-3 py-2 rounded-xl border border-[#DCEDEC] bg-white hover:border-[#159A9A] hover:bg-[#E8F6F5] text-xs font-medium text-[#17343D] flex items-center justify-between transition-colors tabular-nums">
                  <span>04:30 PM</span>
                  <Plus className="h-3.5 w-3.5 text-[#159A9A]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
