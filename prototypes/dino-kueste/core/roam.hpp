#pragma once

// Portable Smaragdküste contact laws, using metres, seconds and kilograms.
// The complete free-riding simulation and world sampling live in ../roam.gd.
#include <algorithm>
#include <cmath>

namespace ttk::roam {
inline constexpr double body = 2350., rider = 65., basket = 19.;

inline double grip_at(double s, double side) {
    auto unit = [](double x) { return std::clamp(x, 0., 1.); };
    const double mud = unit(std::min(s - 85., 103. - s)) * unit((1.8 - side) / .85);
    const double ford = unit(std::min(s - 58., 74. - s)) * unit((side - 6.6) / 1.4);
    const double patch = .13 * std::sin(s * 3.1 + side * 2.7) * std::cos(.83 * s - 1.6 * side);
    const double dry = s >= 122. && s <= 148. ? .89 : .97;
    return std::clamp(dry - mud * (.57 + patch) - ford * .46, .2, 1.);
}

inline double takeoff(double speed, double extension, double grip, bool cargo) {
    const double mass = body + rider + (cargo ? basket : 0.);
    const double push = (body + rider) * (2.25 + .265 * speed + .28 * extension);
    return push * (.68 + .32 * grip) / mass;
}

inline double severity(double speed, double drop, bool cargo) {
    const double load = 1. + (cargo ? basket / rider * .4 : 0.);
    return std::clamp((.015 + .014 * speed * speed + .024 * drop * drop) * load, 0., 1.);
}
} // namespace ttk::roam
