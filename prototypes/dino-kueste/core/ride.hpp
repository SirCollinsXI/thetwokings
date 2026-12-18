#pragma once

// TTK riding prototype. C++17, no rendering or runtime dependencies.
// The web counterpart is ../ride.gd. Both take fixed steps of 1/60 s.
#include <algorithm>
#include <array>
#include <cmath>

namespace ttk {
struct Ride {
    static constexpr std::array<double, 5> bumps{44, 92, 123, 146, 177};
    static constexpr double finish = 200.0;
    double travel = 0, offset = 0, speed = 0, balance = 0, roll = 0;
    double stand = 0, compression = 0, elapsed = 0;
    int saves = 0;
    bool done = false;
    double steer = 0, warning = bumps.front(), landing = 0, saved = 0, mud = 0, gait = 0;

    void advance(double dt, double throttle, double turn, double weight, bool rise, bool sprint) {
        if (done || dt <= 0) return;
        using std::clamp;
        elapsed += dt;
        saved = std::max(0., saved - dt);
        release = std::max(0., release - dt);
        if (raised && !rise && stand >= .38) {
            release = .48;
            if (landing > 0) cushion();
        }
        raised = rise;
        if (rise) release = 0;
        stand += ((rise ? 1. : 0.) - stand) * (1. - std::exp(-10 * dt));
        if (landing > 0) {
            landing = std::max(0., landing - dt);
            if (landing == 0) speed *= .91;
        }

        const double wet = clamp(std::min(travel - 85., 103. - travel), 0., 1.);
        mud = wet * clamp((1.8 - offset) / .85, 0., 1.);
        steer += (clamp(turn, -1., 1.) - steer) * (1. - std::exp(-9 * dt));
        const double drive = clamp(throttle, -1., 1.);
        double goal = 4.6 + drive * (drive < 0 ? 4.6 : 1.4);
        if (sprint && drive >= 0) goal = 8.;
        goal *= (1. - .34 * mud) * (1. - .12 * std::abs(balance)) * (1. + .12 * saved);
        const double change = dt * (speed < goal ? 5. : 7.5);
        speed += clamp(goal - speed, -change, change);
        const double ds = std::min(speed * dt, finish - travel);
        travel += ds;
        gait += ds * (6.2831853071795864769 / 2.85);
        const double grip = 1. - .65 * mud;
        double target = std::min(3.2, speed * .68) * (steer + mud * .17 * std::sin(gait * .21));
        if (std::abs(offset) >= 3.25 && target * offset > 0) target = 0;
        const double lateral = (target - slide) * 7.5 * grip;
        slide += lateral * dt;
        offset = clamp(offset + slide * dt, -3.25, 3.25);
        if (std::abs(offset) >= 3.25) slide = 0;

        const double load = speed / 6.;
        const double bank = steer * .39 * load + std::sin(gait) * .063 * load;
        const double torque = 69. * (clamp(weight, -1., 1.) * .86 + roll - balance) - 9. * (sway - tilt);
        tilt += (46. * (bank - roll) - 9.5 * tilt - torque * .11) * dt;
        sway += (torque - 12. * balance - 3.5 * sway - lateral * (.85 + stand * .4)) * dt;
        roll = clamp(roll + tilt * dt, -1., 1.);
        balance = clamp(balance + sway * dt, -1., 1.);

        if (bump < bumps.size() && travel >= bumps[bump]) {
            tilt += bump % 2 == 0 ? 1.6 : -1.6;
            sway -= tilt * 1.4;
            sink = 9. + speed;
            ++bump;
            if (release > 0) cushion();
            else if (rise && stand >= .38) landing = .55;
            else speed *= .91;
        }
        warning = bump < bumps.size() ? bumps[bump] - travel : 999.;
        sink -= (113. * compression + 13. * sink) * dt;
        compression = clamp(compression + sink * dt, 0., 1.);
        if (compression == 0.) sink = 0;
        done = travel >= finish;
    }

private:
    std::size_t bump = 0;
    double release = 0, sink = 0, slide = 0, tilt = 0, sway = 0;
    bool raised = false;

    void cushion() {
        ++saves;
        landing = release = 0;
        saved = 1;
        sway *= .32;
        tilt *= .54;
        sink = 4.8;
    }
};
} // namespace ttk
