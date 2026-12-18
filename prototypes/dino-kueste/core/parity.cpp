#include "ride.hpp"
#include <iostream>
#include <string>

int main() {
    ttk::Ride m;
    std::string first;
    int frames = 0;
    double max_error = 0.;
    while (std::cin >> first) {
        if (first == "reset") { m = {}; continue; }
        double turn, weight;
        bool rise, sprint;
        if (!(std::cin >> turn >> weight >> rise >> sprint)) return 2;
        m.advance(1. / 60., std::stod(first), turn, weight, rise, sprint);
        const double state[]{m.travel, m.offset, m.speed, m.balance, m.roll, m.stand, m.compression,
            m.elapsed, double(m.saves), double(m.done), m.steer, m.warning, m.landing, m.saved, m.mud, m.gait};
        ++frames;
        int column = 0;
        for (double actual : state) {
            double expected;
            if (!(std::cin >> expected)) return 2;
            const double error = std::abs(actual - expected);
            if (!(error <= 1e-6)) {
                std::cerr.precision(13);
                std::cerr << "Divergence at frame " << frames << " field " << column
                          << " Godot " << expected << " C++ " << actual << '\n';
                return 1;
            }
            max_error = std::max(max_error, error);
            ++column;
        }
    }
    if (frames < 10000) return 3;
    std::cout << "PARITY PASS for " << frames << " steps, 16 fields, max error " << max_error << '\n';
}
