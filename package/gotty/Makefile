include $(TOPDIR)/rules.mk

PKG_NAME:=gotty
PKG_VERSION:=1.11.0
PKG_RELEASE:=1
PKG_SOURCE:=gotty_v$(PKG_VERSION)_linux_arm64.tar.gz
PKG_SOURCE_URL:=https://github.com/sorenisanerd/gotty/releases/download/v$(PKG_VERSION)/
PKG_HASH:=f3066e9f6b3614fa9431aa0e0c1836c42cc445c377ba82d0c9623d0061e2e747
PKG_BUILD_DIR:=$(BUILD_DIR)/$(PKG_NAME)-$(PKG_VERSION)

include $(INCLUDE_DIR)/package.mk

define Package/gotty
  SECTION:=utils
  CATEGORY:=Utilities
  TITLE:=GoTTY web terminal (prebuilt arm64)
  DEPENDS:=@aarch64
endef

define Package/gotty/description
 Share your terminal as a web application. Vendored prebuilt arm64
 release because the packages feed has no gotty and ttyd exits
 immediately on this build.
endef

define Build/Prepare
	mkdir -p $(PKG_BUILD_DIR)
	tar -xzf $(DL_DIR)/$(PKG_SOURCE) -C $(PKG_BUILD_DIR)
endef

define Build/Compile
endef

define Package/gotty/install
	$(INSTALL_DIR) $(1)/usr/bin $(1)/etc/init.d
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/gotty $(1)/usr/bin/gotty
	$(INSTALL_BIN) ./files/gotty.init $(1)/etc/init.d/gotty
endef

$(eval $(call BuildPackage,gotty))
