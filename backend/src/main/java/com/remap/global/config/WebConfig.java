package com.remap.global.config;

import com.remap.upload.service.FileStorageService;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * 프론트엔드 정적 파일 서빙 설정.
 *
 * <p>배포할 때는 React 빌드 결과물(frontend/dist)을 JAR 안의 static 폴더에 넣어 하나의 서버에서 함께 서비스한다. 이렇게 하면
 * 브라우저 입장에서 API 와 화면이 같은 출처라 CORS 설정이 필요 없다.
 *
 * <p>React Router 는 /map, /mypage 같은 주소를 브라우저 안에서 처리한다. 사용자가 그 주소를 직접 입력하거나 새로고침하면
 * 서버로 요청이 오는데, 해당 이름의 파일이 없으므로 그냥 두면 404 가 된다. 그래서 실제 파일이 없는 경로는 index.html 을 돌려주어
 * React Router 가 이어받게 한다.
 *
 * <p>단, /api 와 Swagger 경로는 컨트롤러가 처리해야 하므로 index.html 로 보내지 않는다.
 *
 * <p>게시글에 올린 사진/동영상은 /uploads/** 로 디스크(upload.dir)에서 바로 내려준다. 동영상 구간 탐색(Range 요청)도 여기서
 * 처리된다.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final String[] BACKEND_PREFIXES = {"api/", "swagger-ui", "v3/api-docs", "uploads/"};

    private final FileStorageService storageService;

    public WebConfig(FileStorageService storageService) {
        this.storageService = storageService;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // 업로드 파일. 파일 이름이 UUID 라 내용이 바뀌지 않으므로 오래 캐시해도 된다.
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(storageService.rootDirectory().toUri().toString())
                .setCacheControl(CacheControl.maxAge(30, TimeUnit.DAYS).cachePublic());

        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(
                        new PathResourceResolver() {
                            @Override
                            protected Resource getResource(String resourcePath, Resource location)
                                    throws IOException {

                                Resource requested = location.createRelative(resourcePath);

                                // 실제로 존재하는 파일(js, css, 이미지 등)은 그대로 내려준다.
                                if (requested.exists() && requested.isReadable()) {
                                    return requested;
                                }

                                // 백엔드가 처리해야 하는 경로는 여기서 가로채지 않는다.
                                for (String prefix : BACKEND_PREFIXES) {
                                    if (resourcePath.startsWith(prefix)) {
                                        return null;
                                    }
                                }

                                // 나머지는 React Router 가 처리하도록 index.html 을 돌려준다.
                                ClassPathResource indexHtml = new ClassPathResource("/static/index.html");
                                return indexHtml.exists() ? indexHtml : null;
                            }
                        });
    }
}
