#include "roam.hpp"
#include <iostream>

int main() {
    using namespace ttk::roam;
    int rows = 0;
    double s, side, speed, extension, drop, loaded, grip, launch, impact;
    while (std::cin >> s >> side >> speed >> extension >> drop >> loaded >> grip >> launch >> impact) {
        ++rows;
        const double g = grip_at(s, side);
        if (!(std::abs(g - grip) < 1e-8 &&
              std::abs(takeoff(speed, extension, g, loaded) - launch) < 1e-8 &&
              std::abs(severity(speed, drop, loaded) - impact) < 1e-8)) {
            std::cerr << "Divergence at row " << rows << ", s=" << s << ", side=" << side << '\n';
            return 1;
        }
    }
    if (!std::cin.eof() || rows != 4096) {
        std::cerr << "Incomplete trace (" << rows << " rows)\n";
        return 1;
    }
    std::cout << "ROAM PARITY PASS " << rows << " grip, takeoff and impact samples\n";
}
