package com.employeems.settings;
import org.springframework.data.jpa.repository.JpaRepository; import java.util.Optional;
public interface SettingsRepository extends JpaRepository<UserSetting,Long>{Optional<UserSetting> findByEmail(String email);}
